<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MedicineResource extends JsonResource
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
            'name' => $this->name,
            'unit' => $this->unit,
            'stock' => $this->stock,
            'expiryDate' => $this->expiry_date?->toDateString(),
            'isExpired' => $this->isExpired(),
            'isExpiringSoon' => $this->isExpiringSoon(),
            'status' => $this->status,
            'avgDailyUsage' => $this->avg_daily_usage !== null ? round((float) $this->avg_daily_usage, 2) : null,
            'daysRemaining' => $this->days_remaining,
            'reorderSoon' => (bool) $this->reorder_soon,
            'updatedAt' => $this->updated_at?->toISOString(),
        ];
    }
}
