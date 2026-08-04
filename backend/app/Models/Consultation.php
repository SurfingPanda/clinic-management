<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Consultation extends Model
{
    protected $fillable = [
        'employee_id',
        'employee_name',
        'department',
        'date',
        'time',
        'chief_complaint',
        'history',
        'diagnosis',
        'treatment_plan',
        'follow_up_date',
        'nurse_name',
    ];

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
