package com.example.backend.billing;

import org.springframework.web.bind.annotation.*;

/** Thay ReportController (bỏ xuất CSV); vẫn gọi ReportService nguyên bản để trang căn hộ hiện đủ mục Công nợ. */
@RequestMapping("/api/v1")
class ReportReadShim {
    private final ReportService reports;
    ReportReadShim(ReportService reports) { this.reports = reports; }
    @GetMapping("/reports/periods/{periodId}")
    ReportService.PeriodReport period(@PathVariable Long periodId, @RequestParam String apartmentCode, @RequestParam String feeCode, @RequestParam String status) {
        return reports.period(periodId, apartmentCode, feeCode, status);
    }
    @GetMapping("/apartments/{apartmentId}/receivables")
    ReportService.ApartmentDebt apartment(@PathVariable Long apartmentId) { return reports.apartment(apartmentId); }
}
