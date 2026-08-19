<?php

namespace Database\Seeders;

use App\Models\Absence;
use App\Models\BloodPressureRecord;
use App\Models\Employee;
use App\Models\IncidentReport;
use App\Models\Medicine;
use App\Models\Visitation;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DemoDataSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * A 1x1 transparent PNG, used as a placeholder signature image so
     * demo records pass the same `data:image/...;base64,` shape real
     * signature-pad captures produce.
     */
    private const PLACEHOLDER_SIGNATURE =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    private const NURSE = 'Andrea Robles';

    /**
     * Seed 10 demo records each for clinic visitation, BP monitoring,
     * incident reports, and absenteeism, so those pages/dashboard cards
     * have realistic data to look at.
     */
    public function run(): void
    {
        $employees = collect([
            ['name' => 'Marco Feliz', 'department' => 'Warehouse'],
            ['name' => 'Dana Whitfield', 'department' => 'Assembly A'],
            ['name' => 'Priya Raman', 'department' => 'QA Lab'],
            ['name' => 'Selma Ortiz', 'department' => 'Packing'],
            ['name' => 'Ines Kaufman', 'department' => 'Finance'],
            ['name' => 'Henrik Vass', 'department' => 'Logistics'],
            ['name' => 'Tobias Lund', 'department' => 'Assembly B'],
            ['name' => 'Owen Baptiste', 'department' => 'Maintenance'],
            ['name' => 'Carla Mendez', 'department' => 'Accounting'],
            ['name' => 'Ryan Delacruz', 'department' => 'IT'],
        ])->map(fn (array $data) => Employee::firstOrCreate(['name' => $data['name']], $data));

        $this->seedVisitations($employees);
        $this->seedBloodPressureRecords($employees);
        $this->seedIncidentReports($employees);
        $this->seedAbsences($employees);
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Employee>  $employees
     */
    private function seedVisitations($employees): void
    {
        if (Visitation::count() >= 10) {
            return;
        }

        $medicine = fn (string $name) => Medicine::where('name', $name)->first();

        $rows = [
            ['emp' => 0, 'days' => 0, 'time' => '10:14', 'complaint' => 'Eye irritation', 'assessment' => 'Mild conjunctival redness, no discharge.', 'remarks' => 'Advised to avoid rubbing, recheck if it persists.', 'medicines' => []],
            ['emp' => 1, 'days' => 0, 'time' => '09:55', 'complaint' => 'Headache, dizziness', 'assessment' => 'BP within normal range, likely tension headache.', 'remarks' => 'Advised rest and hydration.', 'medicines' => [['name' => 'Paracetamol 500mg', 'qty' => 2]]],
            ['emp' => 2, 'days' => 0, 'time' => '09:41', 'complaint' => 'Cut on left hand', 'assessment' => 'Shallow laceration, bleeding controlled.', 'remarks' => 'Wound cleaned and dressed; incident report filed.', 'medicines' => [['name' => 'Povidone-Iodine Solution', 'qty' => 1]]],
            ['emp' => 3, 'days' => 1, 'time' => '13:20', 'complaint' => 'Fever, 38.2 °C', 'assessment' => 'Low-grade fever, no other symptoms.', 'remarks' => 'Sent home to rest, advised to return if fever persists.', 'medicines' => [['name' => 'Paracetamol 500mg', 'qty' => 2]]],
            ['emp' => 4, 'days' => 1, 'time' => '08:41', 'complaint' => 'Routine BP check', 'assessment' => 'Reading within normal range.', 'remarks' => 'No follow-up needed.', 'medicines' => []],
            ['emp' => 5, 'days' => 2, 'time' => '11:05', 'complaint' => 'Allergic rhinitis', 'assessment' => 'Sneezing and nasal congestion, no fever.', 'remarks' => 'Given antihistamine, advised to monitor.', 'medicines' => [['name' => 'Cetirizine 10mg', 'qty' => 1]]],
            ['emp' => 6, 'days' => 3, 'time' => '14:30', 'complaint' => 'Stomach ache', 'assessment' => 'Mild cramping, no vomiting.', 'remarks' => 'Given medication, advised bland diet.', 'medicines' => [['name' => 'Loperamide 2mg', 'qty' => 2]]],
            ['emp' => 7, 'days' => 4, 'time' => '10:00', 'complaint' => 'Minor burn on forearm', 'assessment' => 'First-degree burn, small area.', 'remarks' => 'Cooled and dressed the wound.', 'medicines' => [['name' => 'Band-Aid (box)', 'qty' => 1]]],
            ['emp' => 8, 'days' => 5, 'time' => '15:12', 'complaint' => 'Back pain', 'assessment' => 'Muscular strain, likely from lifting.', 'remarks' => 'Advised rest and proper lifting technique.', 'medicines' => [['name' => 'Ibuprofen 200mg', 'qty' => 2]]],
            ['emp' => 9, 'days' => 6, 'time' => '09:15', 'complaint' => 'Sore throat', 'assessment' => 'Mild pharyngeal redness, no fever.', 'remarks' => 'Advised warm fluids and rest.', 'medicines' => [['name' => 'Amoxicillin 500mg', 'qty' => 3], ['name' => 'Paracetamol 500mg', 'qty' => 2]]],
        ];

        foreach ($rows as $row) {
            $date = Carbon::today()->subDays($row['days']);
            $employee = $employees[$row['emp']];

            $visitation = Visitation::create([
                'date' => $date->toDateString(),
                'time' => $row['time'],
                'patient_name' => $employee->name,
                'department' => $employee->department,
                'complaint' => $row['complaint'],
                'assessment' => $row['assessment'],
                'remarks' => $row['remarks'],
                'employee_id' => $employee->id,
            ]);

            foreach ($row['medicines'] as $line) {
                $medicineModel = $medicine($line['name']);

                if ($medicineModel === null) {
                    continue;
                }

                $visitation->medicines()->create([
                    'medicine_id' => $medicineModel->id,
                    'quantity' => $line['qty'],
                ]);
            }
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Employee>  $employees
     */
    private function seedBloodPressureRecords($employees): void
    {
        if (BloodPressureRecord::count() >= 10) {
            return;
        }

        $rows = [
            ['emp' => 0, 'days' => 0, 'systolic' => 168, 'diastolic' => 104],
            ['emp' => 1, 'days' => 0, 'systolic' => 146, 'diastolic' => 92],
            ['emp' => 4, 'days' => 1, 'systolic' => 134, 'diastolic' => 86],
            ['emp' => 2, 'days' => 1, 'systolic' => 118, 'diastolic' => 76],
            ['emp' => 3, 'days' => 2, 'systolic' => 122, 'diastolic' => 80],
            ['emp' => 5, 'days' => 3, 'systolic' => 112, 'diastolic' => 72],
            ['emp' => 6, 'days' => 4, 'systolic' => 138, 'diastolic' => 88],
            ['emp' => 7, 'days' => 5, 'systolic' => 108, 'diastolic' => 70],
            ['emp' => 8, 'days' => 6, 'systolic' => 152, 'diastolic' => 96],
            ['emp' => 9, 'days' => 7, 'systolic' => 116, 'diastolic' => 74],
        ];

        foreach ($rows as $row) {
            $employee = $employees[$row['emp']];

            BloodPressureRecord::create([
                'date' => Carbon::today()->subDays($row['days'])->toDateString(),
                'employee_name' => $employee->name,
                'department' => $employee->department,
                'systolic' => $row['systolic'],
                'diastolic' => $row['diastolic'],
                'signature' => self::PLACEHOLDER_SIGNATURE,
                'employee_id' => $employee->id,
            ]);
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Employee>  $employees
     */
    private function seedIncidentReports($employees): void
    {
        if (IncidentReport::count() >= 10) {
            return;
        }

        $rows = [
            ['emp' => 2, 'days' => 0, 'age' => 27, 'gender' => 'female', 'part' => 'Left hand', 'nature' => 'Laceration', 'time' => '09:41', 'location' => 'QA Lab', 'desc' => 'Cut left hand on a metal edge while inspecting a sample.', 'treatment' => 'Wound cleaned, disinfected, and dressed with gauze.'],
            ['emp' => 7, 'days' => 4, 'age' => 34, 'gender' => 'male', 'part' => 'Right forearm', 'nature' => 'Burn (first-degree)', 'time' => '10:00', 'location' => 'Maintenance shop', 'desc' => 'Brushed against a hot pipe while performing repairs.', 'treatment' => 'Area cooled with water and dressed with a sterile bandage.'],
            ['emp' => 0, 'days' => 6, 'age' => 41, 'gender' => 'male', 'part' => 'Lower back', 'nature' => 'Muscle strain', 'time' => '15:40', 'location' => 'Warehouse bay 3', 'desc' => 'Felt sharp pain while lifting a heavy box off the shelf.', 'treatment' => 'Advised rest, applied cold compress, referred for follow-up.'],
            ['emp' => 6, 'days' => 8, 'age' => 29, 'gender' => 'male', 'part' => 'Right ankle', 'nature' => 'Sprain', 'time' => '08:20', 'location' => 'Assembly line B', 'desc' => 'Twisted ankle stepping off a raised platform.', 'treatment' => 'Ice applied, ankle wrapped, advised to elevate and rest.'],
            ['emp' => 3, 'days' => 10, 'age' => 24, 'gender' => 'female', 'part' => 'Right index finger', 'nature' => 'Pinch injury', 'time' => '11:15', 'location' => 'Packing station 2', 'desc' => 'Finger caught in a conveyor guide while packing.', 'treatment' => 'Cleaned wound, applied antiseptic and bandage.'],
            ['emp' => 5, 'days' => 12, 'age' => 38, 'gender' => 'male', 'part' => 'Eyes', 'nature' => 'Chemical splash', 'time' => '13:50', 'location' => 'Logistics dock', 'desc' => 'Small splash of cleaning solvent while transferring containers.', 'treatment' => 'Eyes flushed with water for 15 minutes, referred to physician.'],
            ['emp' => 1, 'days' => 15, 'age' => 31, 'gender' => 'female', 'part' => 'Head', 'nature' => 'Minor bump', 'time' => '09:05', 'location' => 'Assembly line A', 'desc' => 'Bumped head on an overhead beam.', 'treatment' => 'Checked for concussion signs, applied cold compress.'],
            ['emp' => 8, 'days' => 18, 'age' => 45, 'gender' => 'female', 'part' => 'Left knee', 'nature' => 'Bruise', 'time' => '14:10', 'location' => 'Accounting office', 'desc' => 'Slipped on a wet floor near the entrance.', 'treatment' => 'Ice pack applied, advised to rest and monitor swelling.'],
            ['emp' => 9, 'days' => 21, 'age' => 26, 'gender' => 'male', 'part' => 'Right hand', 'nature' => 'Splinter', 'time' => '10:35', 'location' => 'IT server room', 'desc' => 'Got a splinter while handling a wooden pallet.', 'treatment' => 'Splinter removed, wound cleaned and dressed.'],
            ['emp' => 4, 'days' => 24, 'age' => 33, 'gender' => 'female', 'part' => 'Neck', 'nature' => 'Muscle strain', 'time' => '16:00', 'location' => 'Finance office', 'desc' => 'Reported neck stiffness after prolonged desk work.', 'treatment' => 'Advised stretching, cold compress, and ergonomic adjustment.'],
        ];

        foreach ($rows as $row) {
            $employee = $employees[$row['emp']];

            IncidentReport::create([
                'employee_id' => $employee->id,
                'employee_name' => $employee->name,
                'age' => $row['age'],
                'gender' => $row['gender'],
                'affected_body_part' => $row['part'],
                'nature_of_injury' => $row['nature'],
                'accident_date' => Carbon::today()->subDays($row['days'])->toDateString(),
                'accident_time' => $row['time'],
                'location' => $row['location'],
                'description' => $row['desc'],
                'treatment_performed' => $row['treatment'],
                'nurse_name' => self::NURSE,
                'nurse_signature' => self::PLACEHOLDER_SIGNATURE,
            ]);
        }
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Employee>  $employees
     */
    private function seedAbsences($employees): void
    {
        if (Absence::count() >= 10) {
            return;
        }

        $rows = [
            ['emp' => 9, 'from' => 0, 'to' => 2, 'type' => 'sick', 'status' => 'approved', 'reason' => 'Flu-like symptoms, advised to rest at home.'],
            ['emp' => 6, 'from' => 0, 'to' => 0, 'type' => 'emergency', 'status' => 'pending', 'reason' => 'Family emergency, requested same-day leave.'],
            ['emp' => 2, 'from' => -3, 'to' => 2, 'type' => 'vacation', 'status' => 'approved', 'reason' => 'Pre-approved family trip.'],
            ['emp' => 5, 'from' => 1, 'to' => 3, 'type' => 'sick', 'status' => 'pending', 'reason' => 'Recovering from minor surgery.'],
            ['emp' => 0, 'from' => -5, 'to' => -4, 'type' => 'vacation', 'status' => 'approved', 'reason' => 'Personal travel.'],
            ['emp' => 3, 'from' => -2, 'to' => -2, 'type' => 'unauthorized', 'status' => 'denied', 'reason' => 'No call, no show; documentation not provided.'],
            ['emp' => 7, 'from' => -7, 'to' => -6, 'type' => 'bereavement', 'status' => 'approved', 'reason' => 'Bereavement leave for immediate family.'],
            ['emp' => 1, 'from' => -10, 'to' => -9, 'type' => 'sick', 'status' => 'approved', 'reason' => 'Diagnosed with a mild viral infection.'],
            ['emp' => 8, 'from' => 2, 'to' => 2, 'type' => 'other', 'status' => 'pending', 'reason' => 'Personal matters requiring a day off.'],
            ['emp' => 4, 'from' => -14, 'to' => -13, 'type' => 'maternity_paternity', 'status' => 'approved', 'reason' => 'Paternity leave following the birth of a child.'],
        ];

        foreach ($rows as $row) {
            $employee = $employees[$row['emp']];

            Absence::create([
                'employee_id' => $employee->id,
                'employee_name' => $employee->name,
                'department' => $employee->department,
                'date_from' => Carbon::today()->addDays($row['from'])->toDateString(),
                'date_to' => Carbon::today()->addDays($row['to'])->toDateString(),
                'type' => $row['type'],
                'reason' => $row['reason'],
                'status' => $row['status'],
                'documented_by' => self::NURSE,
            ]);
        }
    }
}
