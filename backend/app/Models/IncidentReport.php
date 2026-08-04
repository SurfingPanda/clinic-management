<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncidentReport extends Model
{
    protected $fillable = [
        'employee_id',
        'employee_name',
        'age',
        'gender',
        'affected_body_part',
        'nature_of_injury',
        'accident_date',
        'accident_time',
        'location',
        'description',
        'treatment_performed',
        'nurse_name',
        'nurse_signature',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
