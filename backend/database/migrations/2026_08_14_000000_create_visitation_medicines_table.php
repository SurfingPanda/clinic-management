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
        Schema::create('visitation_medicines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('visitation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('medicine_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('quantity');
            $table->timestamps();
        });

        // Carry each visitation's single dispensed medicine over to its own
        // pivot row so existing records keep their dispense history.
        DB::table('visitations')
            ->whereNotNull('medicine_id')
            ->orderBy('id')
            ->each(function (object $visitation) {
                DB::table('visitation_medicines')->insert([
                    'visitation_id' => $visitation->id,
                    'medicine_id' => $visitation->medicine_id,
                    'quantity' => $visitation->quantity,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            });

        Schema::table('visitations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('medicine_id');
            $table->dropColumn('quantity');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('visitations', function (Blueprint $table) {
            $table->foreignId('medicine_id')->nullable()->after('remarks')->constrained()->nullOnDelete();
            $table->unsignedInteger('quantity')->nullable()->after('medicine_id');
        });

        // Best-effort: only the first dispensed medicine per visitation can
        // be restored to the old single-medicine columns.
        DB::table('visitation_medicines')
            ->orderBy('id')
            ->get()
            ->groupBy('visitation_id')
            ->each(function ($rows, $visitationId) {
                $first = $rows->first();
                DB::table('visitations')->where('id', $visitationId)->update([
                    'medicine_id' => $first->medicine_id,
                    'quantity' => $first->quantity,
                ]);
            });

        Schema::dropIfExists('visitation_medicines');
    }
};
