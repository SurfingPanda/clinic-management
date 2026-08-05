<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\IncidentReportResource;
use App\Models\Employee;
use App\Models\IncidentReport;
use App\Services\AuditLogger;
use Illuminate\Http\Request;

class IncidentReportController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $reports = IncidentReport::latest('accident_date')->latest('accident_time')->latest('id')->get();

        return IncidentReportResource::collection($reports);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $employee = Employee::resolve($validated['employeeName']);

        $report = IncidentReport::create($this->attributes($validated, $employee->id));

        AuditLogger::log(
            'created',
            'IncidentReport',
            $report->id,
            "Filed incident report for \"{$validated['employeeName']}\" ({$validated['natureOfInjury']})"
        );

        return (new IncidentReportResource($report))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, IncidentReport $incidentReport)
    {
        $validated = $request->validate($this->rules());

        $employee = Employee::resolve($validated['employeeName']);

        $incidentReport->update($this->attributes($validated, $employee->id));

        AuditLogger::log(
            'updated',
            'IncidentReport',
            $incidentReport->id,
            "Updated incident report for \"{$validated['employeeName']}\" ({$validated['natureOfInjury']})"
        );

        return new IncidentReportResource($incidentReport);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'employeeName' => ['required', 'string', 'max:255'],
            'age' => ['required', 'integer', 'min:16', 'max:100'],
            'gender' => ['required', 'in:male,female,other'],
            'affectedBodyPart' => ['required', 'string', 'max:255'],
            'natureOfInjury' => ['required', 'string', 'max:255'],
            'accidentDate' => ['required', 'date'],
            'accidentTime' => ['required', 'date_format:H:i'],
            'location' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'treatmentPerformed' => ['required', 'string'],
            'nurseName' => ['required', 'string', 'max:255'],
            'nurseSignature' => [
                'required', 'string', 'regex:/^data:image\/(png|jpeg);base64,/', 'max:2000000',
            ],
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
            'age' => $validated['age'],
            'gender' => $validated['gender'],
            'affected_body_part' => $validated['affectedBodyPart'],
            'nature_of_injury' => $validated['natureOfInjury'],
            'accident_date' => $validated['accidentDate'],
            'accident_time' => $validated['accidentTime'],
            'location' => $validated['location'],
            'description' => $validated['description'],
            'treatment_performed' => $validated['treatmentPerformed'],
            'nurse_name' => $validated['nurseName'],
            'nurse_signature' => $validated['nurseSignature'],
        ];
    }
}
