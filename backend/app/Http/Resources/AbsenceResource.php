<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AbsenceResource extends JsonResource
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
            'dateFrom' => $this->date_from instanceof \DateTimeInterface
                ? $this->date_from->format('Y-m-d')
                : $this->date_from,
            'dateTo' => $this->date_to instanceof \DateTimeInterface
                ? $this->date_to->format('Y-m-d')
                : $this->date_to,
            'type' => $this->type,
            'reason' => $this->reason,
            'status' => $this->status,
            'documentedBy' => $this->documented_by,
        ];
    }
}
