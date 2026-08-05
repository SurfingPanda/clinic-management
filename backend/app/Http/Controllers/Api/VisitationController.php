<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VisitationResource;
use App\Models\Employee;
use App\Models\Medicine;
use App\Models\Visitation;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VisitationController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $visitations = Visitation::with('medicine')
            ->latest('date')->latest('time')->latest('id')->get();

        return VisitationResource::collection($visitations);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'time' => ['required', 'date_format:H:i'],
            'patientName' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'max:255'],
            'complaint' => ['required', 'string'],
            'assessment' => ['required', 'string'],
            'remarks' => ['required', 'string'],
            'medicineId' => ['nullable', 'integer', 'exists:medicines,id'],
            'quantity' => ['required_with:medicineId', 'nullable', 'integer', 'min:1'],
        ]);

        $visitation = DB::transaction(function () use ($validated) {
            if (! empty($validated['medicineId'])) {
                $medicine = Medicine::where('id', $validated['medicineId'])->lockForUpdate()->first();

                if ($medicine->isExpired()) {
                    throw ValidationException::withMessages([
                        'medicineId' => ["{$medicine->name} expired on {$medicine->expiry_date->toDateString()} and can't be dispensed."],
                    ]);
                }

                if ($medicine->stock < $validated['quantity']) {
                    throw ValidationException::withMessages([
                        'quantity' => ["Not enough stock for {$medicine->name}. Available: {$medicine->stock}."],
                    ]);
                }

                $medicine->decrement('stock', $validated['quantity']);

                AuditLogger::log(
                    'dispensed',
                    'Medicine',
                    $medicine->id,
                    "Dispensed {$validated['quantity']} {$medicine->unit} of \"{$medicine->name}\" for visitation ({$validated['patientName']})"
                );
            }

            $employee = Employee::resolve($validated['patientName'], $validated['department']);

            $visitation = Visitation::create([
                'date' => $validated['date'],
                'time' => $validated['time'],
                'patient_name' => $validated['patientName'],
                'department' => $validated['department'],
                'complaint' => $validated['complaint'],
                'assessment' => $validated['assessment'],
                'remarks' => $validated['remarks'],
                'medicine_id' => $validated['medicineId'] ?? null,
                'quantity' => ! empty($validated['medicineId']) ? $validated['quantity'] : null,
                'employee_id' => $employee->id,
            ]);

            AuditLogger::log(
                'created',
                'Visitation',
                $visitation->id,
                "Created visitation for \"{$validated['patientName']}\" ({$validated['department']})"
            );

            return $visitation;
        });

        return (new VisitationResource($visitation->load('medicine')))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Visitation $visitation)
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'time' => ['required', 'date_format:H:i'],
            'patientName' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'max:255'],
            'complaint' => ['required', 'string'],
            'assessment' => ['required', 'string'],
            'remarks' => ['required', 'string'],
            'medicineId' => ['nullable', 'integer', 'exists:medicines,id'],
            'quantity' => ['required_with:medicineId', 'nullable', 'integer', 'min:1'],
        ]);

        DB::transaction(function () use ($validated, $visitation) {
            $oldMedicineId = $visitation->medicine_id;
            $oldQuantity = $visitation->quantity;
            $newMedicineId = $validated['medicineId'] ?? null;
            $newQuantity = ! empty($validated['medicineId']) ? $validated['quantity'] : null;

            if ($oldMedicineId != $newMedicineId || $oldQuantity != $newQuantity) {
                if ($oldMedicineId) {
                    $oldMedicine = Medicine::where('id', $oldMedicineId)->lockForUpdate()->first();
                    $oldMedicine->increment('stock', $oldQuantity ?? 0);

                    AuditLogger::log(
                        'restocked',
                        'Medicine',
                        $oldMedicine->id,
                        "Restocked {$oldQuantity} {$oldMedicine->unit} of \"{$oldMedicine->name}\" (visitation #{$visitation->id} updated)"
                    );
                }

                if ($newMedicineId) {
                    $medicine = Medicine::where('id', $newMedicineId)->lockForUpdate()->first();

                    if ($medicine->isExpired()) {
                        throw ValidationException::withMessages([
                            'medicineId' => ["{$medicine->name} expired on {$medicine->expiry_date->toDateString()} and can't be dispensed."],
                        ]);
                    }

                    if ($medicine->stock < $newQuantity) {
                        throw ValidationException::withMessages([
                            'quantity' => ["Not enough stock for {$medicine->name}. Available: {$medicine->stock}."],
                        ]);
                    }

                    $medicine->decrement('stock', $newQuantity);

                    AuditLogger::log(
                        'dispensed',
                        'Medicine',
                        $medicine->id,
                        "Dispensed {$newQuantity} {$medicine->unit} of \"{$medicine->name}\" for visitation #{$visitation->id}"
                    );
                }
            }

            $employee = Employee::resolve($validated['patientName'], $validated['department']);

            $visitation->update([
                'date' => $validated['date'],
                'time' => $validated['time'],
                'patient_name' => $validated['patientName'],
                'department' => $validated['department'],
                'complaint' => $validated['complaint'],
                'assessment' => $validated['assessment'],
                'remarks' => $validated['remarks'],
                'medicine_id' => $newMedicineId,
                'quantity' => $newQuantity,
                'employee_id' => $employee->id,
            ]);

            AuditLogger::log(
                'updated',
                'Visitation',
                $visitation->id,
                "Updated visitation for \"{$validated['patientName']}\" ({$validated['department']})"
            );
        });

        return new VisitationResource($visitation->load('medicine'));
    }
}
