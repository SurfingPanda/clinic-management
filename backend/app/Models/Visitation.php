<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Visitation extends Model
{
    protected $fillable = [
        'date',
        'time',
        'patient_name',
        'department',
        'complaint',
        'assessment',
        'remarks',
        'employee_id',
    ];

    public function medicines(): HasMany
    {
        return $this->hasMany(VisitationMedicine::class);
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
