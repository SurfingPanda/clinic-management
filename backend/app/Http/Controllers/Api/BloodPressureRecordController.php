<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BloodPressureRecordResource;
use App\Models\BloodPressureRecord;
use App\Models\Employee;
use App\Services\AuditLogger;
use Illuminate\Http\Request;

class BloodPressureRecordController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $records = BloodPressureRecord::latest('date')->latest('id')->get();

        return BloodPressureRecordResource::collection($records);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'employeeName' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'max:255'],
            'systolic' => ['required', 'integer', 'min:60', 'max:260'],
            'diastolic' => ['required', 'integer', 'min:30', 'max:160'],
            'signature' => ['required', 'string', 'regex:/^data:image\/(png|jpeg);base64,/', 'max:2000000'],
        ]);

        $employee = Employee::resolve($validated['employeeName'], $validated['department']);

        $record = BloodPressureRecord::create([
            'date' => $validated['date'],
            'employee_name' => $validated['employeeName'],
            'department' => $validated['department'],
            'systolic' => $validated['systolic'],
            'diastolic' => $validated['diastolic'],
            'signature' => $validated['signature'],
            'employee_id' => $employee->id,
        ]);

        AuditLogger::log(
            'created',
            'BloodPressureRecord',
            $record->id,
            "Recorded blood pressure {$validated['systolic']}/{$validated['diastolic']} for \"{$validated['employeeName']}\""
        );

        return (new BloodPressureRecordResource($record))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, BloodPressureRecord $bloodPressureRecord)
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'employeeName' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'max:255'],
            'systolic' => ['required', 'integer', 'min:60', 'max:260'],
            'diastolic' => ['required', 'integer', 'min:30', 'max:160'],
            'signature' => ['required', 'string', 'regex:/^data:image\/(png|jpeg);base64,/', 'max:2000000'],
        ]);

        $employee = Employee::resolve($validated['employeeName'], $validated['department']);

        $bloodPressureRecord->update([
            'date' => $validated['date'],
            'employee_name' => $validated['employeeName'],
            'department' => $validated['department'],
            'systolic' => $validated['systolic'],
            'diastolic' => $validated['diastolic'],
            'signature' => $validated['signature'],
            'employee_id' => $employee->id,
        ]);

        AuditLogger::log(
            'updated',
            'BloodPressureRecord',
            $bloodPressureRecord->id,
            "Updated blood pressure {$validated['systolic']}/{$validated['diastolic']} for \"{$validated['employeeName']}\""
        );

        return new BloodPressureRecordResource($bloodPressureRecord);
    }
}
