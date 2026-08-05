<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ConsultationResource;
use App\Models\Consultation;
use App\Models\Employee;
use App\Services\AuditLogger;
use Illuminate\Http\Request;

class ConsultationController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $consultations = Consultation::latest('date')->latest('time')->latest('id')->get();

        return ConsultationResource::collection($consultations);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $employee = Employee::resolve($validated['employeeName'], $validated['department']);

        $consultation = Consultation::create($this->attributes($validated, $employee->id));

        AuditLogger::log(
            'created',
            'Consultation',
            $consultation->id,
            "Created consultation for \"{$validated['employeeName']}\" ({$validated['department']})"
        );

        return (new ConsultationResource($consultation))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Consultation $consultation)
    {
        $validated = $request->validate($this->rules());

        $employee = Employee::resolve($validated['employeeName'], $validated['department']);

        $consultation->update($this->attributes($validated, $employee->id));

        AuditLogger::log(
            'updated',
            'Consultation',
            $consultation->id,
            "Updated consultation for \"{$validated['employeeName']}\" ({$validated['department']})"
        );

        return new ConsultationResource($consultation);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'employeeName' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'time' => ['required', 'date_format:H:i'],
            'chiefComplaint' => ['required', 'string'],
            'history' => ['required', 'string'],
            'diagnosis' => ['required', 'string'],
            'treatmentPlan' => ['required', 'string'],
            'followUpDate' => ['nullable', 'date'],
            'nurseName' => ['required', 'string', 'max:255'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function attributes(array $validated, int $employeeId): array
    {
        return [
            'employee_id' => $employeeId,
            'employee_name' => $validated['employeeName'],
            'department' => $validated['department'],
            'date' => $validated['date'],
            'time' => $validated['time'],
            'chief_complaint' => $validated['chiefComplaint'],
            'history' => $validated['history'],
            'diagnosis' => $validated['diagnosis'],
            'treatment_plan' => $validated['treatmentPlan'],
            'follow_up_date' => $validated['followUpDate'] ?? null,
            'nurse_name' => $validated['nurseName'],
        ];
    }
}
