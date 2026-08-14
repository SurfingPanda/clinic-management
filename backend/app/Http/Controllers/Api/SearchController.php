<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CalendarEvent;
use App\Models\Employee;
use App\Models\Medicine;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    private const RESULTS_PER_GROUP = 6;

    /**
     * Search employees, medicines, and calendar entries by name/title in one
     * request, so the navbar can offer a single "jump to" box instead of
     * every module needing its own cross-table search.
     */
    public function index(Request $request)
    {
        $query = trim((string) $request->query('q', ''));

        if ($query === '') {
            return response()->json([
                'employees' => [],
                'medicines' => [],
                'calendarEvents' => [],
            ]);
        }

        $like = '%' . addcslashes($query, '%_\\') . '%';

        $employees = Employee::query()
            ->where(fn ($q) => $q->where('name', 'like', $like)->orWhere('department', 'like', $like))
            ->orderBy('name')
            ->limit(self::RESULTS_PER_GROUP)
            ->get(['id', 'name', 'department']);

        $medicines = Medicine::query()
            ->where('name', 'like', $like)
            ->orderBy('name')
            ->limit(self::RESULTS_PER_GROUP)
            ->get(['id', 'name', 'stock', 'unit']);

        $calendarEvents = CalendarEvent::query()
            ->where(fn ($q) => $q->where('title', 'like', $like)->orWhere('employee_name', 'like', $like))
            ->orderBy('date', 'desc')
            ->limit(self::RESULTS_PER_GROUP)
            ->get(['id', 'title', 'date', 'type']);

        return response()->json([
            'employees' => $employees->map(fn (Employee $e) => [
                'id' => $e->id,
                'name' => $e->name,
                'department' => $e->department,
            ]),
            'medicines' => $medicines->map(fn (Medicine $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'stock' => $m->stock,
                'unit' => $m->unit,
            ]),
            'calendarEvents' => $calendarEvents->map(fn (CalendarEvent $c) => [
                'id' => $c->id,
                'title' => $c->title,
                'date' => $c->date instanceof \DateTimeInterface ? $c->date->format('Y-m-d') : $c->date,
                'type' => $c->type,
            ]),
        ]);
    }
}
