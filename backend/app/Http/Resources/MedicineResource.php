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
        $batches = $this->relationLoaded('batches')
            ? $this->batches->where('quantity_remaining', '>', 0)->values()
            : collect();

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
            'expiredQuantity' => (int) $batches->filter->isExpired()->sum('quantity_remaining'),
            'batches' => $batches->map(fn ($batch) => [
                'id' => $batch->id,
                'quantityReceived' => $batch->quantity_received,
                'quantityRemaining' => $batch->quantity_remaining,
                'expiryDate' => $batch->expiry_date?->toDateString(),
                'receivedAt' => $batch->received_at?->toDateString(),
                'isExpired' => $batch->isExpired(),
            ])->all(),
        ];
    }
}
