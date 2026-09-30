<?php

namespace Database\Seeders;

use App\Models\Medicine;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'admin@clinicportal.com'],
            [
                'name' => 'Admin',
                'password' => 'password123',
                'role' => 'admin',
                'is_active' => true,
            ]
        );

        User::firstOrCreate(
            ['email' => 'andrea@clinicportal.com'],
            [
                'name' => 'Andrea Robles',
                'password' => 'password123',
                'role' => 'staff',
                'is_active' => true,
            ]
        );

        $medicines = [
            ['name' => 'Paracetamol 500mg', 'unit' => 'tablet', 'stock' => 100],
            ['name' => 'Ibuprofen 200mg', 'unit' => 'tablet', 'stock' => 80],
            ['name' => 'Amoxicillin 500mg', 'unit' => 'capsule', 'stock' => 50],
            ['name' => 'Cetirizine 10mg', 'unit' => 'tablet', 'stock' => 60],
            ['name' => 'Loperamide 2mg', 'unit' => 'tablet', 'stock' => 40],
            ['name' => 'Oral Rehydration Salts', 'unit' => 'sachet', 'stock' => 30],
            ['name' => 'Povidone-Iodine Solution', 'unit' => 'bottle', 'stock' => 20],
            ['name' => 'Band-Aid (box)', 'unit' => 'box', 'stock' => 25],
        ];

        foreach ($medicines as $medicine) {
            $record = Medicine::firstOrCreate(
                ['name' => $medicine['name']],
                ['unit' => $medicine['unit'], 'stock' => 0, 'status' => 'active']
            );

            if ($record->wasRecentlyCreated) {
                $record->addBatch($medicine['stock'], null);
            }
        }

        $this->call(DemoDataSeeder::class);
    }
}
