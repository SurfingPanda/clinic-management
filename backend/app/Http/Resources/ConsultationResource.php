<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConsultationResource extends JsonResource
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
            'employeeId' => $this->employee_id,
            'employeeName' => $this->employee_name,
            'department' => $this->department,
            'date' => $this->date instanceof \DateTimeInterface
                ? $this->date->format('Y-m-d')
                : $this->date,
            'time' => substr($this->time, 0, 5),
            'chiefComplaint' => $this->chief_complaint,
            'history' => $this->history,
            'diagnosis' => $this->diagnosis,
            'treatmentPlan' => $this->treatment_plan,
            'followUpDate' => $this->follow_up_date instanceof \DateTimeInterface
                ? $this->follow_up_date->format('Y-m-d')
                : $this->follow_up_date,
            'nurseName' => $this->nurse_name,
        ];
    }
}
