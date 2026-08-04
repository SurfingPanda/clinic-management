<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BloodPressureRecordResource extends JsonResource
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
            'employeeName' => $this->employee_name,
            'department' => $this->department,
            'systolic' => $this->systolic,
            'diastolic' => $this->diastolic,
            'signature' => $this->signature,
            'employeeId' => $this->employee_id,
        ];
    }
}
