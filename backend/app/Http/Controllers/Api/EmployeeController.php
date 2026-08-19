<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Absence;
use App\Models\BloodPressureRecord;
use App\Models\Consultation;
use App\Models\Employee;
use App\Models\IncidentReport;
use App\Models\Visitation;
use Illuminate\Support\Facades\DB;

class EmployeeController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $visitationStats = Visitation::query()
            ->select('employee_id', DB::raw('COUNT(*) as count'), DB::raw('MAX(date) as last_date'))
            ->whereNotNull('employee_id')
            ->groupBy('employee_id')
            ->get()
            ->keyBy('employee_id');

        $bpStats = BloodPressureRecord::query()
            ->select('employee_id', DB::raw('COUNT(*) as count'), DB::raw('MAX(date) as last_date'))
            ->whereNotNull('employee_id')
            ->groupBy('employee_id')
            ->get()
            ->keyBy('employee_id');

        $incidentStats = IncidentReport::query()
            ->select('employee_id', DB::raw('COUNT(*) as count'), DB::raw('MAX(accident_date) as last_date'))
            ->whereNotNull('employee_id')
            ->groupBy('employee_id')
            ->get()
            ->keyBy('employee_id');

        $consultationStats = Consultation::query()
            ->select('employee_id', DB::raw('COUNT(*) as count'), DB::raw('MAX(date) as last_date'))
            ->whereNotNull('employee_id')
            ->groupBy('employee_id')
            ->get()
            ->keyBy('employee_id');

        $employees = Employee::orderBy('name')->get()->map(function (Employee $employee) use ($visitationStats, $bpStats, $incidentStats, $consultationStats) {
            $visitRow = $visitationStats->get($employee->id);
            $bpRow = $bpStats->get($employee->id);
            $incidentRow = $incidentStats->get($employee->id);
            $consultationRow = $consultationStats->get($employee->id);

            $lastDates = array_filter([
                $visitRow->last_date ?? null,
                $bpRow->last_date ?? null,
                $incidentRow->last_date ?? null,
                $consultationRow->last_date ?? null,
            ]);

            return [
                'id' => $employee->id,
                'name' => $employee->name,
                'department' => $employee->department,
                'visitCount' => (int) ($visitRow->count ?? 0) + (int) ($bpRow->count ?? 0) + (int) ($incidentRow->count ?? 0) + (int) ($consultationRow->count ?? 0),
                'lastVisitDate' => empty($lastDates) ? null : max($lastDates),
            ];
        });

        return response()->json(['data' => $employees->values()]);
    }

    /**
     * Display the specified resource.
     */
    public function show(Employee $employee)
    {
        $visitations = Visitation::with('medicines.medicine')
            ->where('employee_id', $employee->id)
            ->latest('date')->latest('id')->get();

        $bpRecords = BloodPressureRecord::where('employee_id', $employee->id)
            ->latest('date')->latest('id')->get();

        $incidentReports = IncidentReport::where('employee_id', $employee->id)
            ->latest('accident_date')->latest('id')->get();

        $consultations = Consultation::where('employee_id', $employee->id)
            ->latest('date')->latest('id')->get();

        $absences = Absence::where('employee_id', $employee->id)
            ->latest('date_from')->latest('id')->get();

        return response()->json([
            'employee' => [
                'id' => $employee->id,
                'name' => $employee->name,
                'department' => $employee->department,
            ],
            'visitations' => $visitations->map(fn (Visitation $visitation) => [
                'id' => $visitation->id,
                'date' => $visitation->date,
                'time' => substr($visitation->time, 0, 5),
                'complaint' => $visitation->complaint,
                'assessment' => $visitation->assessment,
                'remarks' => $visitation->remarks,
                'medicines' => $visitation->medicines->map(fn ($line) => [
                    'medicineId' => $line->medicine_id,
                    'medicineName' => $line->medicine?->name,
                    'quantity' => $line->quantity,
                ]),
            ]),
            'bpRecords' => $bpRecords->map(fn (BloodPressureRecord $record) => [
                'id' => $record->id,
                'date' => $record->date,
                'systolic' => $record->systolic,
                'diastolic' => $record->diastolic,
            ]),
            'incidentReports' => $incidentReports->map(fn (IncidentReport $report) => [
                'id' => $report->id,
                'date' => $report->accident_date,
                'time' => substr($report->accident_time, 0, 5),
                'affectedBodyPart' => $report->affected_body_part,
                'natureOfInjury' => $report->nature_of_injury,
                'location' => $report->location,
                'description' => $report->description,
                'treatmentPerformed' => $report->treatment_performed,
                'nurseName' => $report->nurse_name,
            ]),
            'consultations' => $consultations->map(fn (Consultation $consultation) => [
                'id' => $consultation->id,
                'date' => $consultation->date,
                'time' => substr($consultation->time, 0, 5),
                'chiefComplaint' => $consultation->chief_complaint,
                'history' => $consultation->history,
                'diagnosis' => $consultation->diagnosis,
                'treatmentPlan' => $consultation->treatment_plan,
                'followUpDate' => $consultation->follow_up_date,
                'nurseName' => $consultation->nurse_name,
            ]),
            'absences' => $absences->map(fn (Absence $absence) => [
                'id' => $absence->id,
                'date' => $absence->date_from,
                'dateTo' => $absence->date_to,
                'type' => $absence->type,
                'reason' => $absence->reason,
                'status' => $absence->status,
                'documentedBy' => $absence->documented_by,
            ]),
        ]);
    }
}
