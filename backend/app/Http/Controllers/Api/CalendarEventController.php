<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CalendarEventResource;
use App\Models\CalendarEvent;
use App\Services\AuditLogger;
use Illuminate\Http\Request;

class CalendarEventController extends Controller
{
    public const TYPES = ['event', 'appointment', 'visitation'];

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $events = CalendarEvent::latest('date')->latest('time')->latest('id')->get();

        return CalendarEventResource::collection($events);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());

        $event = CalendarEvent::create($this->attributes($validated));

        AuditLogger::log(
            'created',
            'CalendarEvent',
            $event->id,
            "Scheduled {$validated['type']} \"{$validated['title']}\" on {$validated['date']}"
        );

        return (new CalendarEventResource($event))->response()->setStatusCode(201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, CalendarEvent $calendarEvent)
    {
        $validated = $request->validate($this->rules());

        $calendarEvent->update($this->attributes($validated));

        AuditLogger::log(
            'updated',
            'CalendarEvent',
            $calendarEvent->id,
            "Updated {$validated['type']} \"{$validated['title']}\" on {$validated['date']}"
        );

        return new CalendarEventResource($calendarEvent);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(CalendarEvent $calendarEvent)
    {
        $title = $calendarEvent->title;
        $id = $calendarEvent->id;

        $calendarEvent->delete();

        AuditLogger::log('deleted', 'CalendarEvent', $id, "Removed calendar entry \"{$title}\"");

        return response()->noContent();
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'type' => ['required', 'string', 'in:' . implode(',', self::TYPES)],
            'date' => ['required', 'date'],
            'time' => ['nullable', 'date_format:H:i'],
            'employeeName' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
            'createdBy' => ['required', 'string', 'max:255'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function attributes(array $validated): array
    {
        return [
            'title' => $validated['title'],
            'type' => $validated['type'],
            'date' => $validated['date'],
            'time' => $validated['time'] ?? null,
            'employee_name' => $validated['employeeName'] ?? null,
            'department' => $validated['department'] ?? null,
            'notes' => $validated['notes'] ?? null,
            'created_by' => $validated['createdBy'],
        ];
    }
}
