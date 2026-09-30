<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class Medicine extends Model
{
    /**
     * Trailing window (in days) used to compute average daily usage.
     */
    public const FORECAST_WINDOW_DAYS = 30;

    /**
     * Flag a medicine as needing reorder when projected days remaining falls to or below this.
     */
    public const REORDER_THRESHOLD_DAYS = 14;

    /**
     * Flag a medicine as expiring soon when its expiry date is within this many days.
     */
    public const EXPIRY_WARNING_DAYS = 30;

    protected $fillable = [
        'name',
        'unit',
        'stock',
        'expiry_date',
        'status',
    ];

    protected $casts = [
        'expiry_date' => 'date',
    ];

    public function isExpired(): bool
    {
        return $this->expiry_date !== null && $this->expiry_date->isPast();
    }

    public function isExpiringSoon(): bool
    {
        return $this->expiry_date !== null
            && ! $this->isExpired()
            && now()->diffInDays($this->expiry_date, false) <= self::EXPIRY_WARNING_DAYS;
    }

    public function visitations(): HasMany
    {
        return $this->hasMany(VisitationMedicine::class);
    }

    public function batches(): HasMany
    {
        return $this->hasMany(MedicineBatch::class);
    }

    /**
     * Batches that are neither empty nor expired, in first-expiry-first-out order
     * (undated batches last). Mirrors isPast(): a batch is expired from its expiry date.
     */
    private function usableBatchesQuery()
    {
        return $this->batches()
            ->where('quantity_remaining', '>', 0)
            ->where(fn ($q) => $q->whereNull('expiry_date')->orWhere('expiry_date', '>', now()->toDateString()));
    }

    /**
     * Units that can still be dispensed (excludes expired batches).
     */
    public function usableStock(): int
    {
        return (int) $this->usableBatchesQuery()->sum('quantity_remaining');
    }

    /**
     * Receive a new batch of stock and refresh the medicine's totals.
     */
    public function addBatch(int $quantity, ?string $expiryDate): MedicineBatch
    {
        $batch = $this->batches()->create([
            'quantity_received' => $quantity,
            'quantity_remaining' => $quantity,
            'expiry_date' => $expiryDate,
            'received_at' => now()->toDateString(),
        ]);

        $this->refreshFromBatches();

        return $batch;
    }

    /**
     * Take stock out of batches, earliest expiry first. Expired batches are
     * skipped unless $includeExpired (manual write-offs). Returns the
     * allocation as [batchId => quantity]. Caller must hold a row lock on
     * the medicine and have checked availability.
     *
     * @return array<int, int>
     */
    public function deduct(int $quantity, bool $includeExpired = false): array
    {
        $query = $includeExpired
            ? $this->batches()->where('quantity_remaining', '>', 0)
            : $this->usableBatchesQuery();

        $batches = $query
            ->orderByRaw('expiry_date is null')
            ->orderBy('expiry_date')
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        $allocation = [];
        $left = $quantity;

        foreach ($batches as $batch) {
            if ($left <= 0) {
                break;
            }

            $take = min($left, $batch->quantity_remaining);
            $batch->decrement('quantity_remaining', $take);
            $allocation[$batch->id] = $take;
            $left -= $take;
        }

        $this->refreshFromBatches();

        return $allocation;
    }

    /**
     * Put previously deducted units back into the batches they came from.
     *
     * @param  array<int, int>  $allocation  [batchId => quantity]
     */
    public function returnToBatches(array $allocation): void
    {
        foreach ($allocation as $batchId => $quantity) {
            $this->batches()->whereKey($batchId)->increment('quantity_remaining', $quantity);
        }

        $this->refreshFromBatches();
    }

    /**
     * Recompute total stock and the headline expiry date from the batches.
     * The expiry shown is the earliest one still in date; if every batch with
     * an expiry has lapsed, the earliest lapsed date (so the item reads as expired).
     */
    public function refreshFromBatches(): void
    {
        $remaining = $this->batches()->where('quantity_remaining', '>', 0);

        $stock = (int) (clone $remaining)->sum('quantity_remaining');
        $dated = (clone $remaining)->whereNotNull('expiry_date');

        $expiry = (clone $dated)->where('expiry_date', '>', now()->toDateString())->min('expiry_date')
            ?? (clone $dated)->min('expiry_date');

        // A medicine with undated stock that is still usable shouldn't read as expired.
        if ((clone $remaining)->whereNull('expiry_date')->exists()) {
            $expiry = (clone $dated)->where('expiry_date', '>', now()->toDateString())->min('expiry_date');
        }

        $this->forceFill(['stock' => $stock, 'expiry_date' => $expiry])->save();
    }

    /**
     * All medicines ordered by name, each annotated with forecast attributes
     * (avg_daily_usage, days_remaining, reorder_soon) computed from trailing
     * usage in the visitation_medicines table.
     */
    public static function allWithForecast(): Collection
    {
        $usage = VisitationMedicine::query()
            ->join('visitations', 'visitations.id', '=', 'visitation_medicines.visitation_id')
            ->select('visitation_medicines.medicine_id', DB::raw('SUM(visitation_medicines.quantity) as total_used'))
            ->whereNotNull('visitation_medicines.medicine_id')
            ->where('visitations.date', '>=', now()->subDays(self::FORECAST_WINDOW_DAYS)->toDateString())
            ->groupBy('visitation_medicines.medicine_id')
            ->pluck('total_used', 'medicine_id');

        return static::with(['batches' => fn ($q) => $q
            ->where('quantity_remaining', '>', 0)
            ->orderByRaw('expiry_date is null')
            ->orderBy('expiry_date')
            ->orderBy('id')])->orderBy('name')->get()->each(function (self $medicine) use ($usage) {
            $totalUsed = (int) ($usage[$medicine->id] ?? 0);
            $avgDailyUsage = $totalUsed / self::FORECAST_WINDOW_DAYS;
            $daysRemaining = $avgDailyUsage > 0 ? (int) floor($medicine->stock / $avgDailyUsage) : null;

            $medicine->avg_daily_usage = $avgDailyUsage;
            $medicine->days_remaining = $daysRemaining;
            $medicine->reorder_soon = $medicine->status === 'active'
                && $daysRemaining !== null
                && $daysRemaining <= self::REORDER_THRESHOLD_DAYS;
        });
    }
}
