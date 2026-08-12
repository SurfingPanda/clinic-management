<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AbsenceResource;
use App\Models\Absence;
use App\Models\Employee;
use App\Services\AuditLogger;
use Illuminate\Http\Request;

class AbsenceController extends Controller
{
    public const TYPES = [
        'sick',
        'vacation',
        'emergency',
        'bereavement',
        'maternity_paternity',
        'unauthorized',
        'other',
    ];

    public const STATUSES = ['pending', 'approved', 'denied'];

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $absences = Absence::latest('date_from')->latest('id')->get();

        return AbsenceResource::collection($absences);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $employee = Employee::resolve($validated['employeeName'], $validated['department']);

        $absence = Absence::create($this->attributes($validated, $employee->id));

        AuditLogger::log(
            'created',
            'Absence',
            $absence->id,
            "Logged absence for \"{$validated['employeeName']}\" ({$validated['department']})"
        );

        return (new AbsenceResource($absence))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Absence $absence)
    {
        $validated = $request->validate($this->rules());

        $employee = Employee::resolve($validated['employeeName'], $validated['department']);

        $absence->update($this->attributes($validated, $employee->id));

        AuditLogger::log(
            'updated',
            'Absence',
            $absence->id,
            "Updated absence record for \"{$validated['employeeName']}\" ({$validated['department']})"
        );

        return new AbsenceResource($absence);
    }

    /**
     * Update just the approval status of the resource (quick approve/deny action).
     */
    public function updateStatus(Request $request, Absence $absence)
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:' . implode(',', self::STATUSES)],
        ]);

        $absence->update(['status' => $validated['status']]);

        AuditLogger::log(
            'updated',
            'Absence',
            $absence->id,
            "Marked absence for \"{$absence->employee_name}\" as {$validated['status']}"
        );

        return new AbsenceResource($absence);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'employeeName' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'max:255'],
            'dateFrom' => ['required', 'date'],
            'dateTo' => ['required', 'date', 'after_or_equal:dateFrom'],
            'type' => ['required', 'string', 'in:' . implode(',', self::TYPES)],
            'reason' => ['required', 'string'],
            'status' => ['required', 'string', 'in:' . implode(',', self::STATUSES)],
            'documentedBy' => ['required', 'string', 'max:255'],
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
            'date_from' => $validated['dateFrom'],
            'date_to' => $validated['dateTo'],
            'type' => $validated['type'],
            'reason' => $validated['reason'],
            'status' => $validated['status'],
            'documented_by' => $validated['documentedBy'],
        ];
    }
}
