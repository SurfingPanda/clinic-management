<?php

use App\Http\Controllers\Api\AbsenceController;
use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BloodPressureRecordController;
use App\Http\Controllers\Api\CalendarEventController;
use App\Http\Controllers\Api\ConsultationController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\IncidentReportController;
use App\Http\Controllers\Api\MedicineController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\SessionController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\VisitationController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me', [AuthController::class, 'updateProfile']);
    Route::post('/me/photo', [AuthController::class, 'updateProfilePhoto']);
    Route::delete('/me/photo', [AuthController::class, 'destroyProfilePhoto']);
    Route::put('/me/password', [AuthController::class, 'updatePassword']);
    Route::get('/sessions', [SessionController::class, 'index']);
    Route::delete('/sessions/{tokenId}', [SessionController::class, 'destroy']);

    Route::middleware('role:staff')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/search', [SearchController::class, 'index']);

        Route::get('/employees', [EmployeeController::class, 'index']);
        Route::get('/employees/{employee}', [EmployeeController::class, 'show']);

        Route::get('/visitations', [VisitationController::class, 'index']);
        Route::post('/visitations', [VisitationController::class, 'store']);
        Route::put('/visitations/{visitation}', [VisitationController::class, 'update']);

        Route::get('/consultations', [ConsultationController::class, 'index']);
        Route::post('/consultations', [ConsultationController::class, 'store']);
        Route::put('/consultations/{consultation}', [ConsultationController::class, 'update']);

        Route::get('/medicines', [MedicineController::class, 'index']);
        Route::post('/medicines', [MedicineController::class, 'store']);
        Route::put('/medicines/{medicine}', [MedicineController::class, 'update']);
        Route::post('/medicines/{medicine}/restock', [MedicineController::class, 'restock']);
        Route::delete('/medicines/{medicine}',[MedicineController::class, 'destroy']);

        Route::get('/blood-pressure-records', [BloodPressureRecordController::class, 'index']);
        Route::post('/blood-pressure-records', [BloodPressureRecordController::class, 'store']);
        Route::put('/blood-pressure-records/{bloodPressureRecord}', [BloodPressureRecordController::class, 'update']);

        Route::get('/incident-reports', [IncidentReportController::class, 'index']);
        Route::post('/incident-reports', [IncidentReportController::class, 'store']);
        Route::put('/incident-reports/{incidentReport}', [IncidentReportController::class, 'update']);

        Route::get('/absences', [AbsenceController::class, 'index']);
        Route::post('/absences', [AbsenceController::class, 'store']);
        Route::put('/absences/{absence}', [AbsenceController::class, 'update']);
        Route::patch('/absences/{absence}/status', [AbsenceController::class, 'updateStatus']);

        Route::get('/audit-logs', [AuditLogController::class, 'index']);

        Route::get('/calendar-events', [CalendarEventController::class, 'index']);
        Route::post('/calendar-events', [CalendarEventController::class, 'store']);
        Route::put('/calendar-events/{calendarEvent}', [CalendarEventController::class, 'update']);
        Route::delete('/calendar-events/{calendarEvent}', [CalendarEventController::class, 'destroy']);
    });

    Route::middleware('role:admin')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{user}/password', [UserController::class, 'resetPassword']);
        Route::put('/users/{user}/status', [UserController::class, 'updateStatus']);
    });
});
