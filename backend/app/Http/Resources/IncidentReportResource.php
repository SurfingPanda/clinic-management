<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class IncidentReportResource extends JsonResource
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
            'age' => $this->age,
            'gender' => $this->gender,
            'affectedBodyPart' => $this->affected_body_part,
            'natureOfInjury' => $this->nature_of_injury,
            'accidentDate' => $this->accident_date instanceof \DateTimeInterface
                ? $this->accident_date->format('Y-m-d')
                : $this->accident_date,
            'accidentTime' => substr($this->accident_time, 0, 5),
            'location' => $this->location,
            'description' => $this->description,
            'treatmentPerformed' => $this->treatment_performed,
            'nurseName' => $this->nurse_name,
            'nurseSignature' => $this->nurse_signature,
        ];
    }
}
