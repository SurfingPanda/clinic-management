<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VisitationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'date' => $this->date instanceof \DateTimeInterface
                ? $this->date->format('Y-m-d')
                : $this->date,
            'time' => substr($this->time, 0, 5),
            'patientName' => $this->patient_name,
            'department' => $this->department,
            'complaint' => $this->complaint,
            'assessment' => $this->assessment,
            'remarks' => $this->remarks,
            'medicines' => $this->medicines->map(fn ($line) => [
                'medicineId' => $line->medicine_id,
                'medicineName' => $line->medicine?->name,
                'quantity' => $line->quantity,
            ]),
            'employeeId' => $this->employee_id,
        ];
    }
}
