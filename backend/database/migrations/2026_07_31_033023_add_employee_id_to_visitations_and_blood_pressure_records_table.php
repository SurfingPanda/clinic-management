<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('visitations', function (Blueprint $table) {
            $table->foreignId('employee_id')->nullable()->constrained()->nullOnDelete();
        });

        Schema::table('blood_pressure_records', function (Blueprint $table) {
            $table->foreignId('employee_id')->nullable()->constrained()->nullOnDelete();
        });

        $this->backfillEmployees();
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('visitations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('employee_id');
        });

        Schema::table('blood_pressure_records', function (Blueprint $table) {
            $table->dropConstrainedForeignId('employee_id');
        });
    }

    /**
     * Create an Employee for each distinct name already present in the
     * visitations / blood_pressure_records tables and link existing rows to it.
     */
    private function backfillEmployees(): void
    {
        $findOrCreateEmployee = function (string $name, string $department): int {
            $name = trim($name);

            $employee = DB::table('employees')
                ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
                ->first();

            if ($employee) {
                return $employee->id;
            }

            return DB::table('employees')->insertGetId([
                'name' => $name,
                'department' => $department,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        };

        DB::table('visitations')->whereNull('employee_id')->get(['id', 'patient_name', 'department'])
            ->each(function ($visitation) use ($findOrCreateEmployee) {
                $employeeId = $findOrCreateEmployee($visitation->patient_name, $visitation->department);
                DB::table('visitations')->where('id', $visitation->id)->update(['employee_id' => $employeeId]);
            });

        DB::table('blood_pressure_records')->whereNull('employee_id')->get(['id', 'employee_name', 'department'])
            ->each(function ($record) use ($findOrCreateEmployee) {
                $employeeId = $findOrCreateEmployee($record->employee_name, $record->department);
                DB::table('blood_pressure_records')->where('id', $record->id)->update(['employee_id' => $employeeId]);
            });
    }
};
