
export const printKTDK = (
  students,
  className,
  selectedSemester = "Giữa kỳ I",
  subject = "Tin học",
  namHoc
) => {
  if (!students || students.length === 0) {
    alert("❌ Không có dữ liệu để in!");
    return;
  }

  const isCongNghe =
    subject?.trim().toLowerCase() === "công nghệ";

  const subjectLabel = isCongNghe ? "CÔNG NGHỆ" : "TIN HỌC";

  // Xác định học kỳ
  const termMap = {
    "Giữa kỳ I": "GKI",
    "Cuối kỳ I": "CKI",
    "Giữa kỳ II": "GKII",
    "Cuối năm": "CN"
  };

  const termDoc = termMap[selectedSemester] || "CN";

  const [currentYear, nextYear] = namHoc
    ? namHoc.split("-")
    : ["", ""];

  const hocKy = selectedSemester;

  // Sắp xếp theo tên cuối
  const sorted = [...students].sort((a, b) => {
    const nameA = (a.hoVaTen || "").trim().split(" ").pop();
    const nameB = (b.hoVaTen || "").trim().split(" ").pop();

    return nameA.localeCompare(nameB, "vi", {
      sensitivity: "base"
    });
  });

  const list = sorted.map((s, i) => ({
    ...s,
    stt: i + 1
  }));

  // Hàm lấy dữ liệu: ưu tiên đúng học kỳ trong ktdk
  const getValue = (s, field) => {
    const termData = s.ktdk?.[termDoc] || {};

    if (
      termData[field] !== undefined &&
      termData[field] !== null
    ) {
      return termData[field];
    }

    return s[field] ?? "";
  };

  // Xác định mức đạt của từng học sinh
  const getMucDat = (s) => {
    const mucDat =
      termDoc === "GKI" || termDoc === "GKII"
        ? getValue(s, "dgtx_mucdat")
        : getValue(s, "mucDat");

    return String(mucDat || "").trim().toLowerCase();
  };

  // Thống kê mức đạt
  const mucDatStats = {
    tot: 0,
    hoanThanh: 0,
    chuaHoanThanh: 0
  };

  list.forEach((s) => {
    const mucDat = getMucDat(s);

    if (
      ["t", "tốt", "tot", "hoàn thành tốt", "hoan thanh tot"].includes(
        mucDat
      )
    ) {
      mucDatStats.tot++;
    } else if (
      ["h", "hoàn thành", "hoan thanh"].includes(mucDat)
    ) {
      mucDatStats.hoanThanh++;
    } else if (
      ["c", "chưa hoàn thành", "chua hoan thanh"].includes(mucDat)
    ) {
      mucDatStats.chuaHoanThanh++;
    }
  });

  const totalStudents = list.length;

  const getPercent = (value) => {
    return totalStudents
      ? `${((value / totalStudents) * 100).toFixed(1)}%`
      : "0%";
  };

  const htmlContent = `
    <html>
    <head>
      <meta charset="UTF-8" />
      <title>KTĐK ${className}</title>

      <style>
        @page {
          size: A4 landscape;
          margin: 0.5in;
        }

        body {
          font-family: "Times New Roman", serif;
          font-size: 13px;
          color: #000;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        .school-name {
          font-weight: bold;
          font-size: 14px;
          color: #0d47a1 !important;
        }

        .title {
          text-align: center;
          color: #0d47a1 !important;
          font-weight: bold;
          font-size: 18px;
          margin-top: 5px;
        }

        .subtext {
          text-align: center;
          font-size: 16px;
          margin: 10px 0 15px;
          color: #1565c0 !important;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        th, td {
          border: 1px solid #7895b8;
          padding: 4px 4px;
          line-height: 16px;
          height: 40px;
          max-height: 40px;
          word-wrap: break-word;
          white-space: normal;
          overflow: hidden;
        }

        th {
          color: #ffffff !important;
          background-color: #1565c0 !important;
          font-weight: bold;
          text-align: center;
          vertical-align: middle;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        td {
          text-align: center;
          vertical-align: middle;
          color: #000000;
        }

        td:nth-child(2),
        td:last-child {
          text-align: left;
          padding-left: 6px;
        }

        .stats-title,
        .stats-content,
        .stats-content * {
          color: #0d47a1 !important;
        }

        .stats-title {
          font-weight: bold;
          font-size: 17px;
          margin-top: 30px;
          margin-bottom: 10px;
          color: #0d47a1 !important;
        }

        .stats-content {
          width: 100%;
          margin-left: 20px;
          font-size: 16px;
          line-height: 30px;
          color: #1565c0 !important;
        }

        .stats-row {
          display: grid;
          grid-template-columns: 185px 50px 220px;
          align-items: center;
          color: #1565c0 !important;
        }

        .stats-name {
          font-weight: normal;
          color: #1565c0 !important;
        }

        .stats-count {
          text-align: center;
          color: #0d47a1 !important;
        }

        .stats-percent {
          white-space: nowrap;
          color: #1565c0 !important;
        }

        .stats-percent span + span {
          margin-left: 12px;
        }

        @media print {
          body,
          body * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .stats-title,
          .stats-content {
            break-inside: avoid;
          }
        }
      </style>
    </head>

    <body>
      <div class="school-name">
        TRƯỜNG TIỂU HỌC BÌNH KHÁNH
      </div>

      <div class="title">
        MÔN ${subjectLabel} - LỚP ${className}
      </div>

      <div class="subtext">
        ${hocKy} – NH: ${currentYear}-${nextYear}
      </div>

      <table>
        <thead>
          <tr>
            <th style="width:5%">STT</th>
            <th style="width:23%">Họ và tên</th>
            <th style="width:8%">Lí<br>thuyết</th>
            <th style="width:8%">Thực<br>hành</th>
            <th style="width:8%">Tổng<br>cộng</th>
            <th style="width:8%">Mức<br>đạt</th>
            <th style="width:40%">Nhận xét</th>
          </tr>
        </thead>

        <tbody>
          ${list.map(s => {
            const lyThuyet = getValue(s, "lyThuyet");
            let thucHanh = getValue(s, "thucHanh");
            let tongCong = getValue(s, "tongCong");

            const dgtxNhanXet = getValue(s, "dgtx_nx");
            const mucDat = getValue(s, "mucDat");

            const nhanXet =
              getValue(s, "nhanXet") ||
              dgtxNhanXet ||
              "";

            // Không chuyển T/H/C thành số
            if (
              ["NaN", "undefined", "null"].includes(
                String(thucHanh)
              )
            ) {
              thucHanh = "";
            }

            // Tổng cộng
            if (
              tongCong === "" ||
              tongCong === "NaN" ||
              tongCong === undefined ||
              tongCong === null
            ) {
              if (isCongNghe) {
                tongCong = lyThuyet;
              } else {
                const lt = Number(lyThuyet);
                const th = Number(thucHanh);

                tongCong =
                  (Number.isFinite(lt) ? lt : 0) +
                  (Number.isFinite(th) ? th : 0);
              }
            }

            const mucDatHienThi =
              termDoc === "GKI" || termDoc === "GKII"
                ? getValue(s, "dgtx_mucdat")
                : mucDat;

            return `
              <tr>
                <td>${s.stt}</td>
                <td>${s.hoVaTen || ""}</td>
                <td>${lyThuyet}</td>
                <td>${thucHanh}</td>
                <td>${tongCong}</td>
                <td>${mucDatHienThi}</td>
                <td>${nhanXet}</td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>

      <div class="stats-title">
        THỐNG KÊ KẾT QUẢ ĐÁNH GIÁ
      </div>

      <div class="stats-content">

        <div class="stats-row">
          <span class="stats-name">
            Hoàn thành tốt (T):
          </span>
          <span class="stats-count">
            ${mucDatStats.tot}
          </span>
          <span class="stats-percent">
            <span>Tỉ lệ:</span>
            <span>${getPercent(mucDatStats.tot)}</span>
          </span>
        </div>

        <div class="stats-row">
          <span class="stats-name">
            Hoàn thành (H):
          </span>
          <span class="stats-count">
            ${mucDatStats.hoanThanh}
          </span>
          <span class="stats-percent">
            <span>Tỉ lệ:</span>
            <span>${getPercent(mucDatStats.hoanThanh)}</span>
          </span>
        </div>

        <div class="stats-row">
          <span class="stats-name">
            Chưa hoàn thành (C):
          </span>
          <span class="stats-count">
            ${mucDatStats.chuaHoanThanh}
          </span>
          <span class="stats-percent">
            <span>Tỉ lệ:</span>
            <span>${getPercent(mucDatStats.chuaHoanThanh)}</span>
          </span>
        </div>

      </div>
    </body>
    </html>
  `;

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert(
      "❌ Không thể mở cửa sổ in. Vui lòng cho phép cửa sổ bật lên!"
    );
    return;
  }

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();

  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
};
