<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Employee extends Model
{
    protected $fillable = [
        'name',
        'department',
    ];

    public function visitations(): HasMany
    {
        return $this->hasMany(Visitation::class);
    }

    public function bloodPressureRecords(): HasMany
    {
        return $this->hasMany(BloodPressureRecord::class);
    }

    public function incidentReports(): HasMany
    {
        return $this->hasMany(IncidentReport::class);
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class);
    }

    /**
     * Find an employee by name (case-insensitive, trimmed) or create one.
     * Updates the department to the latest value when one is provided;
     * leaves an existing employee's department untouched otherwise
     * (e.g. incident reports don't collect a department).
     */
    public static function resolve(string $name, ?string $department = null): self
    {
        $name = trim($name);

        $employee = static::whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();

        if ($employee) {
            if ($department !== null) {
                $employee->update(['department' => $department]);
            }

            return $employee;
        }

        return static::create(['name' => $name, 'department' => $department ?? '']);
    }
}
