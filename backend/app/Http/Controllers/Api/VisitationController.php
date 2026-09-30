<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\VisitationResource;
use App\Models\Employee;
use App\Models\Medicine;
use App\Models\Visitation;
use App\Models\VisitationMedicine;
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
        $visitations = Visitation::with('medicines.medicine')
            ->latest('date')->latest('time')->latest('id')->get();

        return VisitationResource::collection($visitations);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $visitation = DB::transaction(function () use ($validated) {
            $employee = Employee::resolve($validated['patientName'], $validated['department']);

            $visitation = Visitation::create([
                'date' => $validated['date'],
                'time' => $validated['time'],
                'patient_name' => $validated['patientName'],
                'department' => $validated['department'],
                'complaint' => $validated['complaint'],
                'assessment' => $validated['assessment'],
                'remarks' => $validated['remarks'],
                'employee_id' => $employee->id,
            ]);

            $this->dispenseMedicines($visitation, $validated['medicines'] ?? []);

            AuditLogger::log(
                'created',
                'Visitation',
                $visitation->id,
                "Created visitation for \"{$validated['patientName']}\" ({$validated['department']})"
            );

            return $visitation;
        });

        return (new VisitationResource($visitation->load('medicines.medicine')))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Visitation $visitation)
    {
        $validated = $request->validate($this->rules());

        DB::transaction(function () use ($validated, $visitation) {
            $this->restockMedicines($visitation);
            $this->dispenseMedicines($visitation, $validated['medicines'] ?? [], forUpdate: true);

            $employee = Employee::resolve($validated['patientName'], $validated['department']);

            $visitation->update([
                'date' => $validated['date'],
                'time' => $validated['time'],
                'patient_name' => $validated['patientName'],
                'department' => $validated['department'],
                'complaint' => $validated['complaint'],
                'assessment' => $validated['assessment'],
                'remarks' => $validated['remarks'],
                'employee_id' => $employee->id,
            ]);

            AuditLogger::log(
                'updated',
                'Visitation',
                $visitation->id,
                "Updated visitation for \"{$validated['patientName']}\" ({$validated['department']})"
            );
        });

        return new VisitationResource($visitation->load('medicines.medicine'));
    }

    /**
     * Return every currently dispensed medicine on this visitation back to
     * stock, then remove the dispense records, so it can be re-dispensed
     * from a clean slate on update.
     */
    private function restockMedicines(Visitation $visitation): void
    {
        foreach ($visitation->medicines()->get() as $line) {
            if ($line->medicine_id === null) {
                continue;
            }

            $medicine = Medicine::where('id', $line->medicine_id)->lockForUpdate()->first();

            $allocation = $line->allocations()->pluck('quantity', 'medicine_batch_id')->all();

            if ($allocation !== []) {
                $medicine->returnToBatches($allocation);
            } else {
                // Dispensed before batch tracking existed: no batch to return to.
                $medicine->addBatch($line->quantity, null);
            }

            AuditLogger::log(
                'restocked',
                'Medicine',
                $medicine->id,
                "Restocked {$line->quantity} {$medicine->unit} of \"{$medicine->name}\" (visitation #{$visitation->id} updated)"
            );
        }

        $visitation->medicines()->delete();
    }

    /**
     * @param  array<int, array{medicineId: int, quantity: int}>  $medicines
     */
    private function dispenseMedicines(Visitation $visitation, array $medicines, bool $forUpdate = false): void
    {
        foreach ($medicines as $line) {
            $medicine = Medicine::where('id', $line['medicineId'])->lockForUpdate()->first();

            if ($medicine->isExpired()) {
                throw ValidationException::withMessages([
                    'medicines' => ["{$medicine->name} expired on {$medicine->expiry_date->toDateString()} and can't be dispensed."],
                ]);
            }

            $usable = $medicine->usableStock();
            if ($usable < $line['quantity']) {
                $expiredNote = $medicine->stock > $usable ? ' (expired stock excluded)' : '';

                throw ValidationException::withMessages([
                    'medicines' => ["Not enough stock for {$medicine->name}. Available: {$usable}{$expiredNote}."],
                ]);
            }

            $allocation = $medicine->deduct($line['quantity']);

            $dispensed = VisitationMedicine::create([
                'visitation_id' => $visitation->id,
                'medicine_id' => $medicine->id,
                'quantity' => $line['quantity'],
            ]);

            foreach ($allocation as $batchId => $quantity) {
                $dispensed->allocations()->create([
                    'medicine_batch_id' => $batchId,
                    'quantity' => $quantity,
                ]);
            }

            AuditLogger::log(
                'dispensed',
                'Medicine',
                $medicine->id,
                $forUpdate
                    ? "Dispensed {$line['quantity']} {$medicine->unit} of \"{$medicine->name}\" for visitation #{$visitation->id}"
                    : "Dispensed {$line['quantity']} {$medicine->unit} of \"{$medicine->name}\" for visitation ({$visitation->patient_name})"
            );
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'date' => ['required', 'date'],
            'time' => ['required', 'date_format:H:i'],
            'patientName' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'max:255'],
            'complaint' => ['required', 'string'],
            'assessment' => ['required', 'string'],
            'remarks' => ['required', 'string'],
            'medicines' => ['array'],
            'medicines.*.medicineId' => ['required', 'integer', 'exists:medicines,id'],
            'medicines.*.quantity' => ['required', 'integer', 'min:1'],
        ];
    }
}
