import React, {
  useEffect,
  useState,
  useContext,
} from "react";

import {
  Box,
  Card,
  Typography,
  FormControl,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  CircularProgress,
} from "@mui/material";

import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Refresh";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

import {
  collection,
  getDocs,
  doc,
  getDoc,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase";
import { exportThongKeExcel } from "../utils/exportThongKeExcel";
import { StudentDataContext } from "../context/StudentDataContext";

export default function ThongKe() {
  const {
    getThongKeForKey,
    setThongKeForKey,
  } = useContext(StudentDataContext);

  const [config, setConfig] = useState({
    hocKy: "Giữa kỳ I",
    mon: "Tin học",
    namHoc: "2026-2027",
  });

  const [rowsToRender, setRowsToRender] = useState([]);
  const [loading, setLoading] = useState(false);

  // MẶC ĐỊNH ẨN TỈ LỆ LÝ THUYẾT VÀ THỰC HÀNH
  const [showDetailPercent, setShowDetailPercent] = useState(false);

  const mapTerm = {
    "Giữa kỳ I": "GKI",
    "Cuối kỳ I": "CKI",
    "Giữa kỳ II": "GKII",
    "Cuối năm": "CN",
  };

  // =====================================================
  // TẠO BỘ THỐNG KÊ
  // =====================================================

  const createEmptyStats = () => ({
    lyThuyetT: 0,
    lyThuyetHT: 0,
    lyThuyetC: 0,

    thucHanhT: 0,
    thucHanhHT: 0,
    thucHanhC: 0,

    tongCongT: 0,
    tongCongHT: 0,
    tongCongC: 0,
  });

  // =====================================================
  // PHÂN LOẠI ĐIỂM
  // =====================================================

  const classifyScore = (value, type, mon) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return null;
    }

    // CÔNG NGHỆ: THỰC HÀNH DÙNG T/H/C
    if (mon === "Công nghệ" && type === "thucHanh") {
      const text = String(value).trim().toUpperCase();

      if (text === "T") return "T";
      if (text === "H" || text === "HT") return "HT";
      if (text === "C") return "C";

      return null;
    }

    const number = Number(value);

    if (!Number.isFinite(number)) return null;

    // CÔNG NGHỆ
    if (mon === "Công nghệ") {
      if (number >= 8.5) return "T";
      if (number >= 5) return "HT";
      return "C";
    }

    // TIN HỌC: LÝ THUYẾT VÀ THỰC HÀNH
    if (type === "lyThuyet" || type === "thucHanh") {
      if (number >= 4.5) return "T";
      if (number >= 2.5) return "HT";
      return "C";
    }

    // TIN HỌC: TỔNG CỘNG
    if (type === "tongCong") {
      if (number >= 8.5) return "T";
      if (number >= 5) return "HT";
      return "C";
    }

    return null;
  };

  // =====================================================
  // CỘNG KẾT QUẢ MỘT HỌC SINH
  // =====================================================

  const addStudentData = (stats, ktdk, mon) => {
    if (!ktdk) return;

    const lyThuyet = classifyScore(
      ktdk.lyThuyet,
      "lyThuyet",
      mon
    );

    if (lyThuyet === "T") stats.lyThuyetT++;
    if (lyThuyet === "HT") stats.lyThuyetHT++;
    if (lyThuyet === "C") stats.lyThuyetC++;

    const thucHanh = classifyScore(
      ktdk.thucHanh,
      "thucHanh",
      mon
    );

    if (thucHanh === "T") stats.thucHanhT++;
    if (thucHanh === "HT") stats.thucHanhHT++;
    if (thucHanh === "C") stats.thucHanhC++;

    const tongCong = classifyScore(
      ktdk.tongCong,
      "tongCong",
      mon
    );

    if (tongCong === "T") stats.tongCongT++;
    if (tongCong === "HT") stats.tongCongHT++;
    if (tongCong === "C") stats.tongCongC++;
  };

  // =====================================================
  // KIỂM TRA LỚP CÓ DỮ LIỆU
  // =====================================================

  const hasStatistics = (stats) =>
    Object.values(stats).some((value) => value > 0);

  // =====================================================
  // GỘP THỐNG KÊ
  // =====================================================

  const mergeStats = (target, source) => {
    Object.keys(target).forEach((key) => {
      target[key] += source[key] || 0;
    });
  };

  // =====================================================
  // TẠO DỮ LIỆU HIỂN THỊ
  // =====================================================

  const getStatsResult = (stats, siSo) => ({
    siSo,

    lyThuyetT: stats.lyThuyetT,
    lyThuyetHT: stats.lyThuyetHT,
    lyThuyetC: stats.lyThuyetC,

    thucHanhT: stats.thucHanhT,
    thucHanhHT: stats.thucHanhHT,
    thucHanhC: stats.thucHanhC,

    tongCongT: stats.tongCongT,
    tongCongHT: stats.tongCongHT,
    tongCongC: stats.tongCongC,
  });

  // =====================================================
  // TÍNH TỈ LỆ %
  // =====================================================

  const getPercent = (value, siSo) => {
    if (!siSo || value <= 0) return "";

    return `${((value / siSo) * 100).toFixed(1)}%`;
  };

  // =====================================================
  // LOAD THỐNG KÊ
  // =====================================================

  const fetchThongKeData = async (
    hocKy,
    mon,
    namHoc,
    forceRefresh = false
  ) => {
    if (!hocKy || !mon || !namHoc) return;

    const namHocKey = namHoc.replace(/-/g, "_");
    const selectedTerm = mapTerm[hocKy];

    if (!selectedTerm) return;

    const subjectKey =
      mon === "Công nghệ" ? "CongNghe" : "TinHoc";

    // CACHE KEY: NĂM HỌC + MÔN + HỌC KỲ
    const cacheKey = `${namHocKey}_${subjectKey}_${selectedTerm}`;

    // =================================================
    // 1. KIỂM TRA CACHE
    // =================================================

    if (!forceRefresh) {
      const cachedRows = getThongKeForKey(cacheKey);

      // [] vẫn là cache hợp lệ, chỉ null mới là chưa có cache
      if (cachedRows !== null && cachedRows !== undefined) {
        console.log("Sử dụng cache thống kê:", cacheKey);

        setRowsToRender(cachedRows);
        setLoading(false);

        return;
      }
    }

    // =================================================
    // 2. KHÔNG CÓ CACHE HOẶC ÉP LÀM MỚI
    // =================================================

    console.log(
      forceRefresh
        ? "Làm mới thống kê từ Firestore:"
        : "Chưa có cache, tải thống kê từ Firestore:",
      cacheKey
    );

    setLoading(true);

    try {
      // 2.1. LẤY DANH SÁCH LỚP

      const danhSachLopRef = doc(
        db,
        "DANHSACH_LOP",
        namHocKey
      );

      const danhSachLopSnap = await getDoc(
        danhSachLopRef
      );

      if (!danhSachLopSnap.exists()) {
        console.error(
          "Không tìm thấy danh sách lớp:",
          `DANHSACH_LOP/${namHocKey}`
        );

        setRowsToRender([]);

        // Lưu cache rỗng
        setThongKeForKey(cacheKey, []);

        return;
      }

      const danhSachLop =
        danhSachLopSnap.data()?.list || [];

      const classes = danhSachLop
        .filter(
          (lop) =>
            lop !== null &&
            lop !== undefined
        )
        .map((lop) => String(lop).trim())
        .filter(Boolean)
        .sort((a, b) => {
          const [aMajor, aMinor = "0"] = a.split(/[._]/);
          const [bMajor, bMinor = "0"] = b.split(/[._]/);

          return (
            Number(aMajor) - Number(bMajor) ||
            aMinor.localeCompare(bMinor, undefined, {
              numeric: true,
            })
          );
        });

      console.log("Năm học:", namHocKey);
      console.log("Môn:", subjectKey);
      console.log("Học kỳ:", selectedTerm);
      console.log("Danh sách lớp:", classes);

      if (classes.length === 0) {
        setRowsToRender([]);

        // Lưu cache rỗng
        setThongKeForKey(cacheKey, []);

        return;
      }

      // =================================================
      // 2.2. ĐỌC HỌC SINH TỪNG LỚP
      // =================================================

      const classResults = await Promise.all(
        classes.map(async (lop) => {
          const classKey = lop.replace(/\./g, "_");

          const hsRef = collection(
            db,
            `DATA_${namHocKey}`,
            classKey,
            "HOCSINH"
          );

          const hsSnap = await getDocs(hsRef);

          const stats = createEmptyStats();

          console.log(
            `Lớp ${lop}:`,
            hsSnap.size,
            "học sinh"
          );

          hsSnap.forEach((studentDoc) => {
            const hs = studentDoc.data();

            const ktdk =
              hs?.[subjectKey]?.ktdk?.[selectedTerm];

            if (!ktdk) return;

            addStudentData(stats, ktdk, mon);
          });

          // CÔNG NGHỆ: ẨN LỚP KHÔNG CÓ DỮ LIỆU
          if (
            mon === "Công nghệ" &&
            !hasStatistics(stats)
          ) {
            return null;
          }

          return {
            type: "class",
            label: lop.replace(/_/g, "."),
            khoi: lop.split(/[._]/)[0],

            ...getStatsResult(stats, hsSnap.size),

            stats,
          };
        })
      );

      const filteredClassResults =
        classResults.filter(Boolean);

      // =================================================
      // 2.3. GOM DỮ LIỆU THEO KHỐI
      // =================================================

      const grouped = {};

      filteredClassResults.forEach((item) => {
        if (!grouped[item.khoi]) {
          grouped[item.khoi] = [];
        }

        grouped[item.khoi].push(item);
      });

      const rows = [];
      const schoolStats = createEmptyStats();
      let schoolSiSo = 0;

      Object.keys(grouped)
        .sort((a, b) => Number(a) - Number(b))
        .forEach((khoi) => {
          const khoiStats = createEmptyStats();
          let khoiSiSo = 0;

          grouped[khoi].forEach((item) => {
            mergeStats(khoiStats, item.stats);
            khoiSiSo += item.siSo;

            rows.push({
              ...item,
              stats: undefined,
            });
          });

          mergeStats(schoolStats, khoiStats);
          schoolSiSo += khoiSiSo;

          rows.push({
            type: "khoi",
            label: `KHỐI ${khoi}`,
            khoi,

            ...getStatsResult(khoiStats, khoiSiSo),
          });
        });

      // =================================================
      // 2.4. TỔNG HỢP TOÀN TRƯỜNG
      // =================================================

      if (
        mon !== "Công nghệ" ||
        filteredClassResults.length > 0
      ) {
        rows.push({
          type: "truong",
          label: "TOÀN TRƯỜNG",

          ...getStatsResult(schoolStats, schoolSiSo),
        });
      }

      // =================================================
      // 2.5. CẬP NHẬT STATE VÀ CACHE
      // =================================================

      console.log("Kết quả thống kê:", rows);

      setRowsToRender(rows);

      // Lưu kết quả để những lần sau không phải đọc Firestore
      setThongKeForKey(cacheKey, rows);

    } catch (err) {
      console.error("Lỗi khi thống kê:", err);
      setRowsToRender([]);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // THEO DÕI CONFIG
  // =====================================================

  useEffect(() => {
    const ref = doc(db, "CONFIG", "config");

    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();

          setConfig({
            hocKy: data.hocKy || "Giữa kỳ I",
            mon: data.mon || "Tin học",
            namHoc: data.namHoc || "2026-2027",
          });
        }
      },
      (err) => {
        console.error("Lỗi theo dõi CONFIG:", err);
      }
    );

    return () => unsubscribe();
  }, []);

  // =====================================================
  // TỰ ĐỘNG LOAD KHI CONFIG THAY ĐỔI
  // =====================================================

  useEffect(() => {
    if (config.hocKy && config.mon && config.namHoc) {
      fetchThongKeData(
        config.hocKy,
        config.mon,
        config.namHoc
      );
    }
  }, [config.hocKy, config.mon, config.namHoc]);

  // =====================================================
  // HIỂN THỊ SỐ LƯỢNG
  // =====================================================

  const renderCount = (value) =>
    value > 0 ? value : "";

  // =====================================================
  // STYLE HEADER
  // =====================================================

  const headerCellSx = {
    backgroundColor: "#1976d2",
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    border: "1px solid #fff",
    whiteSpace: "nowrap",
    py: 1,
  };

  // =====================================================
  // HEADER TẦNG 3: SL / TL
  // =====================================================

  const renderSubHeader = (showPercent = true) => (
    <>
      <TableCell sx={headerCellSx}>SL</TableCell>

      {showPercent && (
        <TableCell sx={headerCellSx}>
          Tỉ lệ (%)
        </TableCell>
      )}
    </>
  );

  // =====================================================
  // HEADER TẦNG 2: TỐT / HT / C
  // =====================================================

  const renderCategoryHeader = (showPercent = true) => (
    <>
      <TableCell
        colSpan={showPercent ? 2 : 1}
        sx={headerCellSx}
      >
        TỐT
      </TableCell>

      <TableCell
        colSpan={showPercent ? 2 : 1}
        sx={headerCellSx}
      >
        HT
      </TableCell>

      <TableCell
        colSpan={showPercent ? 2 : 1}
        sx={headerCellSx}
      >
        C
      </TableCell>
    </>
  );

  // =====================================================
  // HIỂN THỊ CẶP SL / TL
  // =====================================================

  const renderStatCells = (value, siSo, fontWeight) => (
    <>
      <TableCell
        align="center"
        sx={{
          fontWeight,
          minWidth: 55,
        }}
      >
        {renderCount(value)}
      </TableCell>

      <TableCell
        align="center"
        sx={{
          fontWeight: "bold",
          color: "#1976d2",
          fontSize: "0.85rem",
          minWidth: 85,
          whiteSpace: "nowrap",
        }}
      >
        {getPercent(value, siSo)}
      </TableCell>
    </>
  );

  // =====================================================
  // HIỂN THỊ CÁC DÒNG
  // =====================================================

  const renderRows = (rows) => {
    return rows.map((row, idx) => {
      const isKhoi = row.type === "khoi";
      const isTruong = row.type === "truong";

      const rowStyle = isTruong
        ? { backgroundColor: "#ffe5e5" }
        : isKhoi
        ? { backgroundColor: "#e0f0ff" }
        : {};

      const textColor = isTruong
        ? "#d32f2f"
        : isKhoi
        ? "#1976d2"
        : "inherit";

      const fontWeight =
        isKhoi || isTruong ? "bold" : 500;

      const renderGroup = (t, ht, c) => (
        <>
          {showDetailPercent ? (
            <>
              {renderStatCells(t, row.siSo, fontWeight)}
              {renderStatCells(ht, row.siSo, fontWeight)}
              {renderStatCells(c, row.siSo, fontWeight)}
            </>
          ) : (
            <>
              <TableCell align="center" sx={{ fontWeight }}>
                {renderCount(t)}
              </TableCell>

              <TableCell align="center" sx={{ fontWeight }}>
                {renderCount(ht)}
              </TableCell>

              <TableCell align="center" sx={{ fontWeight }}>
                {renderCount(c)}
              </TableCell>
            </>
          )}
        </>
      );

      return (
        <TableRow
          key={`${row.label}-${idx}`}
          sx={rowStyle}
        >
          {/* KHỐI / LỚP */}
          <TableCell
            align="center"
            sx={{
              fontWeight,
              color: textColor,
              borderRight: "1px solid #ccc",
              whiteSpace: "nowrap",
            }}
          >
            {row.label}
          </TableCell>

          {/* SĨ SỐ */}
          <TableCell
            align="center"
            sx={{
              fontWeight,
              minWidth: 65,
            }}
          >
            {renderCount(row.siSo)}
          </TableCell>

          {/* LÝ THUYẾT */}
          {renderGroup(
            row.lyThuyetT,
            row.lyThuyetHT,
            row.lyThuyetC
          )}

          {/* THỰC HÀNH */}
          {renderGroup(
            row.thucHanhT,
            row.thucHanhHT,
            row.thucHanhC
          )}

          {/* TỔNG CỘNG: LUÔN HIỂN THỊ SL VÀ TL */}
          {renderStatCells(
            row.tongCongT,
            row.siSo,
            fontWeight
          )}

          {renderStatCells(
            row.tongCongHT,
            row.siSo,
            fontWeight
          )}

          {renderStatCells(
            row.tongCongC,
            row.siSo,
            fontWeight
          )}
        </TableRow>
      );
    });
  };

  // =====================================================
  // TỔNG SỐ CỘT
  // =====================================================

  const totalColumns = showDetailPercent ? 20 : 14;

  // =====================================================
  // GIAO DIỆN
  // =====================================================

  return (
    <Box
      sx={{
        minHeight: "100vh",
        //backgroundColor: "#e3f2fd",
        p: { xs: 1, md: 3 },
      }}
    >
      <Card
        elevation={4}
        sx={{
          p: { xs: 1.5, md: 3 },
          borderRadius: 3,
          width: "100%",
          maxWidth: 1400,
          mx: "auto",
          ml: { xs: 1, md: -3 },
          mt: -3,
          position: "relative",
        }}
      >
        {/* NHÓM NÚT CÔNG CỤ */}
        <Box
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            zIndex: 2,
          }}
        >
          {/* XUẤT EXCEL */}
          <Tooltip title="Tải xuống Excel" arrow>
            <IconButton
              onClick={() =>
                exportThongKeExcel(rowsToRender, config)
              }
              sx={{
                color: "primary.main",
                bgcolor: "white",
                boxShadow: 2,
                "&:hover": {
                  bgcolor: "primary.light",
                  color: "white",
                },
              }}
            >
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {/* LÀM MỚI: BỎ QUA CACHE */}
          <Tooltip title="Làm mới dữ liệu thống kê" arrow>
            <span>
              <IconButton
                disabled={loading}
                onClick={() =>
                  fetchThongKeData(
                    config.hocKy,
                    config.mon,
                    config.namHoc,
                    true
                  )
                }
                sx={{
                  color: "success.main",
                  bgcolor: "white",
                  boxShadow: 2,
                  "&:hover": {
                    bgcolor: "success.light",
                    color: "white",
                  },
                }}
              >
                <RefreshIcon
                  fontSize="small"
                  sx={{
                    animation: loading
                      ? "spin 1s linear infinite"
                      : "none",
                    "@keyframes spin": {
                      "0%": {
                        transform: "rotate(0deg)",
                      },
                      "100%": {
                        transform: "rotate(360deg)",
                      },
                    },
                  }}
                />
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        {/* TIÊU ĐỀ */}
        <Typography
          variant="h5"
          fontWeight="bold"
          color="primary"
          sx={{
            textAlign: "center",
            mb: 2,
            mt: 1,
          }}
        >
          {`THỐNG KÊ ${config.hocKy?.toUpperCase() || ""}`}
        </Typography>

        {/* CHỌN MÔN VÀ MỞ RỘNG */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 2,
            mb: 3,
            flexWrap: "wrap",
          }}
        >
          <Typography fontWeight="bold">
            Môn:
          </Typography>

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <Select
              value={config.mon || "Tin học"}
              onChange={(e) => {
                setConfig((prev) => ({
                  ...prev,
                  mon: e.target.value,
                }));
              }}
            >
              <MenuItem value="Tin học">
                Tin học
              </MenuItem>

              <MenuItem value="Công nghệ">
                Công nghệ
              </MenuItem>
            </Select>
          </FormControl>

          {/* MỞ RỘNG / THU GỌN */}
          <Tooltip
            title={
              showDetailPercent
                ? "Thu gọn cột tỉ lệ"
                : "Mở rộng cột tỉ lệ"
            }
            arrow
          >
            <IconButton
              onClick={() =>
                setShowDetailPercent((prev) => !prev)
              }
              sx={{
                color: "primary.main",
                border: "1px solid #90caf9",
                borderRadius: 2,
                px: 1.5,
                gap: 0.5,
                "&:hover": {
                  bgcolor: "#e3f2fd",
                },
              }}
            >
              {showDetailPercent ? (
                <ExpandLessIcon />
              ) : (
                <ExpandMoreIcon />
              )}

              <Typography
                variant="body2"
                fontWeight="bold"
                sx={{ whiteSpace: "nowrap" }}
              >
                {showDetailPercent
                  ? "Thu gọn %"
                  : "Mở rộng %"}
              </Typography>
            </IconButton>
          </Tooltip>
        </Box>

        {/* BẢNG THỐNG KÊ */}
        <TableContainer
          component={Paper}
          sx={{
            width: "100%",
            overflowX: "auto",
          }}
        >
          <Table
            size="small"
            sx={{
              minWidth: showDetailPercent ? 1500 : 1050,
              border: "1px solid #ccc",
              "& td, & th": {
                border: "1px solid #ccc",
              },
            }}
          >
            <TableHead>
              {/* TẦNG 1 */}
              <TableRow>
                <TableCell
                  rowSpan={3}
                  sx={{
                    ...headerCellSx,
                    minWidth: 150,
                  }}
                >
                  KHỐI / LỚP
                </TableCell>

                <TableCell
                  rowSpan={3}
                  sx={{
                    ...headerCellSx,
                    minWidth: 75,
                  }}
                >
                  SĨ SỐ
                </TableCell>

                <TableCell
                  colSpan={showDetailPercent ? 6 : 3}
                  sx={headerCellSx}
                >
                  LÝ THUYẾT
                </TableCell>

                <TableCell
                  colSpan={showDetailPercent ? 6 : 3}
                  sx={headerCellSx}
                >
                  THỰC HÀNH
                </TableCell>

                <TableCell
                  colSpan={6}
                  sx={headerCellSx}
                >
                  TỔNG CỘNG
                </TableCell>
              </TableRow>

              {/* TẦNG 2 */}
              <TableRow>
                {renderCategoryHeader(showDetailPercent)}
                {renderCategoryHeader(showDetailPercent)}
                {renderCategoryHeader(true)}
              </TableRow>

              {/* TẦNG 3 */}
              <TableRow>
                {renderSubHeader(showDetailPercent)}
                {renderSubHeader(showDetailPercent)}
                {renderSubHeader(showDetailPercent)}

                {renderSubHeader(showDetailPercent)}
                {renderSubHeader(showDetailPercent)}
                {renderSubHeader(showDetailPercent)}

                {renderSubHeader(true)}
                {renderSubHeader(true)}
                {renderSubHeader(true)}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={totalColumns}
                    align="center"
                    sx={{ py: 4 }}
                  >
                    <CircularProgress size={28} />

                    <Typography sx={{ mt: 1 }}>
                      Đang thống kê dữ liệu...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : rowsToRender.length > 0 ? (
                renderRows(rowsToRender)
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={totalColumns}
                    align="center"
                    sx={{ py: 3 }}
                  >
                    Không có dữ liệu thống kê.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* GHI CHÚ */}
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            display: "block",
            mt: 2,
            textAlign: "right",
          }}
        >
          {config.mon === "Công nghệ"
            ? "Công nghệ: Lý thuyết và tổng cộng: Tốt ≥ 8,5; HT từ 5 đến dưới 8,5. Thực hành phân loại theo T/H/C."
            : "Tin học: Lý thuyết và thực hành: Tốt ≥ 4,5; HT từ 2,5 đến dưới 4,5. Tổng cộng: Tốt ≥ 8,5; HT từ 5 đến dưới 8,5."}
        </Typography>
      </Card>
    </Box>
  );
}