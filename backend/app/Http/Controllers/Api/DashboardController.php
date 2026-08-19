<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BloodPressureRecord;
use App\Models\Medicine;
use App\Models\Visitation;

class DashboardController extends Controller
{
    /**
     * Display an aggregated summary for the dashboard home page.
     */
    public function index()
    {
        $today = now()->toDateString();

        $reorderItems = Medicine::allWithForecast()
            ->filter(fn (Medicine $medicine) => $medicine->reorder_soon)
            ->values();

        $recentBpAlerts = BloodPressureRecord::query()
            ->where(function ($query) {
                $query->where('systolic', '>=', 130)->orWhere('diastolic', '>=', 80);
            })
            ->latest('date')->latest('id')->limit(5)->get();

        return response()->json([
            'stats' => [
                'totalVisitations' => Visitation::count(),
                'visitationsToday' => Visitation::where('date', $today)->count(),
                'bpChecksToday' => BloodPressureRecord::where('date', $today)->count(),
                'reorderCount' => $reorderItems->count(),
            ],
            'reorderItems' => $reorderItems->map(fn (Medicine $medicine) => [
                'id' => $medicine->id,
                'name' => $medicine->name,
                'unit' => $medicine->unit,
                'stock' => $medicine->stock,
                'daysRemaining' => $medicine->days_remaining,
            ]),
            'recentBpAlerts' => $recentBpAlerts->map(fn (BloodPressureRecord $record) => [
                'id' => $record->id,
                'date' => $record->date,
                'employeeName' => $record->employee_name,
                'department' => $record->department,
                'systolic' => $record->systolic,
                'diastolic' => $record->diastolic,
            ]),
        ]);
    }
}
