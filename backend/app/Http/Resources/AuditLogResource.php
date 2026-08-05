<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuditLogResource extends JsonResource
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
            'createdAt' => $this->created_at?->toISOString(),
            'userName' => $this->user_name,
            'action' => $this->action,
            'module' => $this->subject_type,
            'subjectId' => $this->subject_id,
            'description' => $this->description,
        ];
    }
}
