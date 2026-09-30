<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VisitationMedicine extends Model
{
    protected $fillable = [
        'visitation_id',
        'medicine_id',
        'quantity',
    ];

    /**
     * The batches this dispensed line was drawn from.
     */
    public function allocations(): HasMany
    {
        return $this->hasMany(VisitationMedicineBatch::class);
    }

    public function visitation(): BelongsTo
    {
        return $this->belongsTo(Visitation::class);
    }

    public function medicine(): BelongsTo
    {
        return $this->belongsTo(Medicine::class);
    }
}
