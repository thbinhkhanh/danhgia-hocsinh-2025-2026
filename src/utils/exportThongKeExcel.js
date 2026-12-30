
import ExcelJS from "exceljs/dist/exceljs.min.js";
import { saveAs } from "file-saver";

/**
 * Xuất Excel thống kê 3 tầng:
 *
 * Tầng 1: LÝ THUYẾT - THỰC HÀNH - TỔNG CỘNG
 * Tầng 2: TỐT - HT - C
 * Tầng 3: SL - TL
 *
 * @param {Array} rowsToRender
 * @param {Object} config
 */

export const exportThongKeExcel = async (
  rowsToRender,
  config
) => {
  if (!rowsToRender || rowsToRender.length === 0) {
    alert("Không có dữ liệu để xuất Excel!");
    return;
  }

  try {
    // =================================================
    // 1. THÔNG TIN CHUNG
    // =================================================

    const getSchoolYear = () => {
      const now = new Date();
      const y = now.getFullYear();

      return now.getMonth() + 1 >= 8
        ? `${y}-${y + 1}`
        : `${y - 1}-${y}`;
    };

    const schoolYear = config?.namHoc || getSchoolYear();

    const subjectLabel =
      config?.mon === "Công nghệ"
        ? "CÔNG NGHỆ"
        : "TIN HỌC";

    // =================================================
    // 2. WORKBOOK
    // =================================================

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet("Thống kê", {
      pageSetup: {
        paperSize: 9,
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });

    // =================================================
    // 3. MÀU SẮC
    // =================================================

    const BLUE = "FF1976D2";
    const DARK_BLUE = "FF0D47A1";
    const LIGHT_BLUE = "FFE3F2FD";
    const LIGHT_RED = "FFFFE5E5";
    const RED = "FFD32F2F";
    const WHITE = "FFFFFFFF";
    const BLACK = "FF000000";

    const thinBorder = {
      top: { style: "thin", color: { argb: "FF999999" } },
      bottom: { style: "thin", color: { argb: "FF999999" } },
      left: { style: "thin", color: { argb: "FF999999" } },
      right: { style: "thin", color: { argb: "FF999999" } },
    };

    // =================================================
    // 4. TIÊU ĐỀ
    // =================================================

    const row1 = sheet.addRow([
      "TRƯỜNG TIỂU HỌC BÌNH KHÁNH",
    ]);

    sheet.mergeCells("A1:T1");

    row1.getCell(1).font = {
      size: 12,
      bold: true,
      color: { argb: DARK_BLUE },
    };

    row1.getCell(1).alignment = {
      horizontal: "left",
      vertical: "middle",
    };

    row1.height = 22;

    sheet.addRow([]);

    const row3 = sheet.addRow([
      `THỐNG KÊ ${config?.hocKy?.toUpperCase() || ""} – MÔN ${subjectLabel}`,
    ]);

    sheet.mergeCells("A3:T3");

    row3.getCell(1).font = {
      size: 16,
      bold: true,
      color: { argb: DARK_BLUE },
    };

    row3.getCell(1).alignment = {
      horizontal: "center",
      vertical: "middle",
    };

    row3.height = 28;

    const row4 = sheet.addRow([
      `Năm học: ${schoolYear}`,
    ]);

    sheet.mergeCells("A4:T4");

    row4.getCell(1).font = {
      size: 12,
      bold: true,
    };

    row4.getCell(1).alignment = {
      horizontal: "center",
      vertical: "middle",
    };

    row4.height = 22;

    sheet.addRow([]);

    // =================================================
    // 5. HEADER 3 TẦNG
    // =================================================

    // TẦNG 1
    sheet.addRow([
      "KHỐI / LỚP",
      "SĨ SỐ",
      "LÝ THUYẾT",
      "",
      "",
      "",
      "",
      "",
      "THỰC HÀNH",
      "",
      "",
      "",
      "",
      "",
      "TỔNG CỘNG",
      "",
      "",
      "",
      "",
      "",
    ]);

    // TẦNG 2
    sheet.addRow([
      "",
      "",
      "TỐT",
      "",
      "HT",
      "",
      "C",
      "",
      "TỐT",
      "",
      "HT",
      "",
      "C",
      "",
      "TỐT",
      "",
      "HT",
      "",
      "C",
      "",
    ]);

    // TẦNG 3
    sheet.addRow([
      "",
      "",
      "SL",
      "TL",
      "SL",
      "TL",
      "SL",
      "TL",
      "SL",
      "TL",
      "SL",
      "TL",
      "SL",
      "TL",
      "SL",
      "TL",
      "SL",
      "TL",
      "SL",
      "TL",
    ]);

    // =================================================
    // 6. GỘP Ô HEADER
    // =================================================

    // TẦNG 1
    sheet.mergeCells("A6:A8");
    sheet.mergeCells("B6:B8");

    sheet.mergeCells("C6:H6");
    sheet.mergeCells("I6:N6");
    sheet.mergeCells("O6:T6");

    // TẦNG 2
    const categoryRanges = [
      "C7:D7",
      "E7:F7",
      "G7:H7",

      "I7:J7",
      "K7:L7",
      "M7:N7",

      "O7:P7",
      "Q7:R7",
      "S7:T7",
    ];

    categoryRanges.forEach((range) => {
      sheet.mergeCells(range);
    });

    // =================================================
    // 7. ĐỊNH DẠNG HEADER
    // =================================================

    [6, 7, 8].forEach((rowNumber) => {
      const headerRow = sheet.getRow(rowNumber);

      headerRow.height = rowNumber === 8 ? 22 : 25;

      headerRow.eachCell((cell) => {
        cell.font = {
          bold: true,
          size: 11,
          color: { argb: WHITE },
        };

        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: BLUE },
        };

        cell.alignment = {
          horizontal: "center",
          vertical: "middle",
          wrapText: true,
        };

        cell.border = thinBorder;
      });
    });

    // =================================================
    // 8. HÀM TÍNH TỈ LỆ
    // =================================================

    const getPercent = (value, siSo) => {
      if (!siSo || !value) return "";

      return value / siSo;
    };

    // =================================================
    // 9. LẤY DỮ LIỆU THEO NHÓM
    // =================================================

    const getGroupValues = (row, prefix) => {
      return [
        row[`${prefix}T`] || 0,
        row[`${prefix}HT`] || 0,
        row[`${prefix}C`] || 0,
      ];
    };

    // =================================================
    // 10. TẠO DÒNG DỮ LIỆU
    // =================================================

    rowsToRender.forEach((row) => {
      const siSo = Number(row.siSo) || 0;

      const lyThuyet = getGroupValues(
        row,
        "lyThuyet"
      );

      const thucHanh = getGroupValues(
        row,
        "thucHanh"
      );

      const tongCong = getGroupValues(
        row,
        "tongCong"
      );

      // TẠO 18 CỘT SL / TL
      const statValues = [
        ...lyThuyet,
        ...thucHanh,
        ...tongCong,
      ];

      const excelData = [
        row.label,
        siSo || "",
      ];

      statValues.forEach((value) => {
        excelData.push(
          value || "",
          getPercent(value, siSo)
        );
      });

      const excelRow = sheet.addRow(excelData);

      excelRow.height = 23;

      // =================================================
      // 11. ĐỊNH DẠNG CÁC Ô DỮ LIỆU
      // =================================================

      excelRow.eachCell({ includeEmpty: true }, (cell, col) => {
        cell.alignment = {
          horizontal: "center",
          vertical: "middle",
          wrapText: true,
        };

        cell.border = thinBorder;

        cell.font = {
          size: 11,
          color: { argb: BLACK },
        };

        // CỘT KHỐI / LỚP
        if (col === 1) {
          cell.alignment = {
            horizontal: "center",
            vertical: "middle",
          };
        }

        // CỘT TỈ LỆ %
        if (col >= 4 && col <= 20 && col % 2 === 0) {
          cell.font = {
            size: 10,
            bold: true,
            color: { argb: BLUE },
          };

          if (typeof cell.value === "number") {
            cell.numFmt = "0.0%";
          }
        }

        // =================================================
        // DÒNG KHỐI
        // =================================================

        if (row.type === "khoi") {
          cell.font = {
            ...cell.font,
            bold: true,
            color: {
              argb:
                col >= 4 && col <= 20 && col % 2 === 0
                  ? BLUE
                  : DARK_BLUE,
            },
          };

          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: LIGHT_BLUE },
          };
        }

        // =================================================
        // DÒNG TOÀN TRƯỜNG
        // =================================================

        if (row.type === "truong") {
          cell.font = {
            ...cell.font,
            bold: true,
            color: {
              argb:
                col >= 4 && col <= 20 && col % 2 === 0
                  ? BLUE
                  : RED,
            },
          };

          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: LIGHT_RED },
          };
        }
      });
    });

    // =================================================
    // 12. ĐỘ RỘNG CỘT
    // =================================================

    sheet.columns = [
      { width: 16 }, // A: KHỐI / LỚP
      { width: 10 }, // B: SĨ SỐ

      { width: 9 },  // C: LT TỐT SL
      { width: 10 }, // D: LT TỐT TL
      { width: 9 },  // E: LT HT SL
      { width: 10 }, // F: LT HT TL
      { width: 9 },  // G: LT C SL
      { width: 10 }, // H: LT C TL

      { width: 9 },  // I: TH TỐT SL
      { width: 10 }, // J: TH TỐT TL
      { width: 9 },  // K: TH HT SL
      { width: 10 }, // L: TH HT TL
      { width: 9 },  // M: TH C SL
      { width: 10 }, // N: TH C TL

      { width: 9 },  // O: TC TỐT SL
      { width: 10 }, // P: TC TỐT TL
      { width: 9 },  // Q: TC HT SL
      { width: 10 }, // R: TC HT TL
      { width: 9 },  // S: TC C SL
      { width: 10 }, // T: TC C TL
    ];

    // =================================================
    // 13. CỐ ĐỊNH TIÊU ĐỀ
    // =================================================

    sheet.views = [
      {
        state: "frozen",
        xSplit: 2,
        ySplit: 8,
      },
    ];

    // =================================================
    // 14. CĂN CHỈNH TRANG IN
    // =================================================

    sheet.pageSetup = {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: {
        left: 0.25,
        right: 0.25,
        top: 0.5,
        bottom: 0.5,
        header: 0.2,
        footer: 0.2,
      },
    };

    // =================================================
    // 15. LƯU FILE
    // =================================================

    const buffer = await workbook.xlsx.writeBuffer();

    const safeTerm = (
      config?.hocKy || "ThongKe"
    ).replace(/\s+/g, "_");

    saveAs(
      new Blob([buffer], {
        type:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      `Thong_ke_${safeTerm}_${subjectLabel}_${schoolYear}.xlsx`
    );

  } catch (err) {
    console.error("Lỗi xuất Excel:", err);
    alert("Xuất Excel thất bại!");
  }
};
