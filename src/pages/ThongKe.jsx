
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
  Button,
  ButtonGroup,
  Divider,
} from "@mui/material";

import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Refresh";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import TableChartIcon from "@mui/icons-material/TableChart";
import BarChartIcon from "@mui/icons-material/BarChart";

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

// =====================================================
// CẤU HÌNH BIỂU ĐỒ
// =====================================================

const CHART_COLORS = {
  T: "#2e7d32",
  HT: "#ed9b18",
  C: "#d32f2f",
  blue: "#1976d2",
};

const METRICS = {
  lyThuyet: {
    label: "Lý thuyết",
    prefix: "lyThuyet",
  },
  thucHanh: {
    label: "Thực hành",
    prefix: "thucHanh",
  },
  tongCong: {
    label: "Tổng cộng",
    prefix: "tongCong",
  },
};

const getMetricValues = (row, metric) => {
  const prefix = METRICS[metric]?.prefix || "tongCong";

  return {
    T: Number(row?.[`${prefix}T`] || 0),
    HT: Number(row?.[`${prefix}HT`] || 0),
    C: Number(row?.[`${prefix}C`] || 0),
  };
};

const getTotal = (values) =>
  values.T + values.HT + values.C;

const getPercentValue = (value, total) =>
  total > 0 ? (value / total) * 100 : 0;

// =====================================================
// CHÚ GIẢI BIỂU ĐỒ
// =====================================================

function ChartLegend() {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: { xs: 1.5, sm: 3 },
        mt: 1,
        mb: 2,
      }}
    >
      {[
        ["T", "Tốt"],
        ["HT", "Hoàn thành"],
        ["C", "Chưa hoàn thành"],
      ].map(([key, label]) => (
        <Box
          key={key}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.7,
          }}
        >
          <Box
            sx={{
              width: 12,
              height: 12,
              borderRadius: 0.5,
              bgcolor: CHART_COLORS[key],
            }}
          />

          <Typography variant="caption" fontWeight={600}>
            {label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

// =====================================================
// BIỂU ĐỒ THANH NGANG NHÓM THEO LỚP
// =====================================================

function GroupedBarChart({ rows, metric, title }) {
  const values = rows.map((row) => ({
    label: row.label,
    ...getMetricValues(row, metric),
  }));

  const maxValue = Math.max(
    1,
    ...values.flatMap((item) => [
      item.T,
      item.HT,
      item.C,
    ])
  );

  const series = [
    { key: "T", label: "Tốt", color: CHART_COLORS.T },
    { key: "HT", label: "HT", color: CHART_COLORS.HT },
    { key: "C", label: "Chưa HT", color: CHART_COLORS.C },
  ];

  return (
    <Box sx={{ width: "100%" }}>
      {values.length === 0 ? (
        <Typography
          color="text.secondary"
          textAlign="center"
          py={4}
        >
          Không có dữ liệu biểu đồ.
        </Typography>
      ) : (
        <Box>
          {/* THANG GIÁ TRỊ */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              ml: { xs: "65px", sm: "75px" },
              mr: 0.5,
              mb: 1,
            }}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
              <Typography
                key={ratio}
                variant="caption"
                color="text.secondary"
              >
                {Math.round(maxValue * ratio)}
              </Typography>
            ))}
          </Box>

          {/* DANH SÁCH LỚP */}
          <Box
            sx={{
              maxHeight: 540,
              overflowY: "auto",
              pr: 0.5,
            }}
          >
            {values.map((item, index) => (
              <Box
                key={`${item.label}-${index}`}
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "58px minmax(0, 1fr)",
                    sm: "68px minmax(0, 1fr)",
                  },
                  gap: 1,
                  alignItems: "center",
                  py: 1.1,
                  px: 0.5,
                  borderBottom: "1px solid #eeeeee",
                  "&:hover": {
                    bgcolor: "#f5f9ff",
                  },
                }}
              >
                {/* TÊN LỚP */}
                <Typography
                  variant="body2"
                  fontWeight="bold"
                  color="text.primary"
                  sx={{
                    whiteSpace: "nowrap",
                    textAlign: "center",
                  }}
                >
                  {item.label}
                </Typography>

                {/* BA THANH T / HT / C */}
                <Box sx={{ minWidth: 0 }}>
                  {series.map((serie) => {
                    const value = item[serie.key];
                    const percent = (value / maxValue) * 100;

                    return (
                      <Box
                        key={serie.key}
                        sx={{
                          display: "grid",
                          gridTemplateColumns: {
                            xs: "38px minmax(0, 1fr) 27px",
                            sm: "45px minmax(0, 1fr) 32px",
                          },
                          alignItems: "center",
                          gap: 0.7,
                          mb: 0.55,
                          "&:last-child": {
                            mb: 0,
                          },
                        }}
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {serie.label}
                        </Typography>

                        <Box
                          sx={{
                            height: 12,
                            bgcolor: "#edf0f4",
                            borderRadius: 5,
                            overflow: "hidden",
                            position: "relative",
                          }}
                        >
                          <Box
                            sx={{
                              width: `${percent}%`,
                              height: "100%",
                              bgcolor: serie.color,
                              borderRadius: 5,
                              transition: "width 0.35s ease",
                              minWidth:
                                value > 0 ? 3 : 0,
                            }}
                          />
                        </Box>

                        <Typography
                          variant="caption"
                          fontWeight="bold"
                          textAlign="right"
                          color="text.primary"
                        >
                          {value}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}

// =====================================================
// BIỂU ĐỒ TRÒN
// =====================================================

function PieChart({ row, metric }) {
  const values = getMetricValues(row, metric);
  const total = getTotal(values);

  const tPercent = getPercentValue(values.T, total);
  const htPercent = getPercentValue(values.HT, total);

  const chartStyle =
    total > 0
      ? {
          background: `conic-gradient(
            ${CHART_COLORS.T} 0% ${tPercent}%,
            ${CHART_COLORS.HT} ${tPercent}% ${tPercent + htPercent}%,
            ${CHART_COLORS.C} ${tPercent + htPercent}% 100%
          )`,
        }
      : {
          background: "#e0e0e0",
        };

  return (
    <Card
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 2,
        height: "100%",
      }}
    >
      <Typography
        fontWeight="bold"
        textAlign="center"
        color="primary"
        sx={{ mb: 2 }}
      >
        {row.label}
      </Typography>

      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          mb: 2,
        }}
      >
        <Box
          sx={{
            width: 145,
            height: 145,
            borderRadius: "50%",
            position: "relative",
            ...chartStyle,
          }}
        >
          <Box
            sx={{
              position: "absolute",
              inset: 28,
              borderRadius: "50%",
              bgcolor: "white",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Typography
              variant="h5"
              fontWeight="bold"
              color="primary"
            >
              {total}
            </Typography>

            <Typography variant="caption" color="text.secondary">
              Kết quả
            </Typography>
          </Box>
        </Box>
      </Box>

      {[
        ["T", "Tốt"],
        ["HT", "HT"],
        ["C", "Chưa HT"],
      ].map(([key, label]) => {
        const value = values[key];

        return (
          <Box
            key={key}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 0.7,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.8,
              }}
            >
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  bgcolor: CHART_COLORS[key],
                }}
              />

              <Typography variant="body2">
                {label}
              </Typography>
            </Box>

            <Typography
              variant="body2"
              fontWeight="bold"
            >
              {value} ({getPercentValue(value, total).toFixed(1)}%)
            </Typography>
          </Box>
        );
      })}

      {total === 0 && (
        <Typography
          variant="caption"
          color="text.secondary"
          textAlign="center"
          display="block"
        >
          Chưa có kết quả phân loại
        </Typography>
      )}
    </Card>
  );
}

// =====================================================
// BIỂU ĐỒ XẾP HẠNG LỚP
// =====================================================

function RankingChart({ rows, metric }) {
  const ranking = rows
    .map((row) => {
      const values = getMetricValues(row, metric);

      return {
        label: row.label,
        total: row.siSo || 0,
        T: values.T,
        percent: getPercentValue(
          values.T,
          row.siSo || 0
        ),
      };
    })
    .sort((a, b) => b.percent - a.percent);

  return (
    <Box sx={{ width: "100%" }}>
      {ranking.length === 0 ? (
        <Typography
          textAlign="center"
          color="text.secondary"
          py={3}
        >
          Không có dữ liệu xếp hạng.
        </Typography>
      ) : (
        ranking.map((item, index) => (
          <Box
            key={item.label}
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "38px 75px 1fr 55px",
                sm: "45px 90px 1fr 65px",
              },
              alignItems: "center",
              gap: 1,
              mb: 1.5,
            }}
          >
            <Typography
              fontWeight="bold"
              color={index < 3 ? "primary" : "text.secondary"}
              textAlign="center"
            >
              {index + 1}
            </Typography>

            <Typography
              variant="body2"
              fontWeight="bold"
            >
              {item.label}
            </Typography>

            <Box
              sx={{
                height: 17,
                bgcolor: "#eeeeee",
                borderRadius: 5,
                overflow: "hidden",
              }}
            >
              <Box
                sx={{
                  width: `${Math.min(100, item.percent)}%`,
                  height: "100%",
                  bgcolor: CHART_COLORS.T,
                  borderRadius: 5,
                  transition: "width 0.3s",
                }}
              />
            </Box>

            <Typography
              variant="body2"
              fontWeight="bold"
              textAlign="right"
              color="success.dark"
            >
              {item.percent.toFixed(1)}%
            </Typography>
          </Box>
        ))
      )}
    </Box>
  );
}

// =====================================================
// BIỂU ĐỒ CƠ CẤU 100%
// =====================================================

function StackedBarChart({ rows, metric }) {
  return (
    <Box sx={{ width: "100%" }}>
      {rows.length === 0 ? (
        <Typography
          textAlign="center"
          color="text.secondary"
          py={3}
        >
          Không có dữ liệu.
        </Typography>
      ) : (
        rows.map((row) => {
          const values = getMetricValues(row, metric);
          const total = getTotal(values);

          const t = getPercentValue(values.T, total);
          const ht = getPercentValue(values.HT, total);
          const c = getPercentValue(values.C, total);

          return (
            <Box key={row.label} sx={{ mb: 2 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mb: 0.5,
                }}
              >
                <Typography
                  variant="body2"
                  fontWeight="bold"
                >
                  {row.label}
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  {total} kết quả
                </Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  width: "100%",
                  height: 25,
                  borderRadius: 1,
                  overflow: "hidden",
                  bgcolor: "#eeeeee",
                }}
              >
                {total > 0 ? (
                  <>
                    {t > 0 && (
                      <Box
                        sx={{
                          width: `${t}%`,
                          bgcolor: CHART_COLORS.T,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                          fontSize: 11,
                          fontWeight: "bold",
                        }}
                      >
                        {t >= 12 ? `${t.toFixed(0)}%` : ""}
                      </Box>
                    )}

                    {ht > 0 && (
                      <Box
                        sx={{
                          width: `${ht}%`,
                          bgcolor: CHART_COLORS.HT,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                          fontSize: 11,
                          fontWeight: "bold",
                        }}
                      >
                        {ht >= 12 ? `${ht.toFixed(0)}%` : ""}
                      </Box>
                    )}

                    {c > 0 && (
                      <Box
                        sx={{
                          width: `${c}%`,
                          bgcolor: CHART_COLORS.C,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                          fontSize: 11,
                          fontWeight: "bold",
                        }}
                      >
                        {c >= 12 ? `${c.toFixed(0)}%` : ""}
                      </Box>
                    )}
                  </>
                ) : null}
              </Box>

              <Typography
                variant="caption"
                color="text.secondary"
              >
                Tốt: {values.T} ({t.toFixed(1)}%) · HT: {values.HT} ({ht.toFixed(1)}%) · C: {values.C} ({c.toFixed(1)}%)
              </Typography>
            </Box>
          );
        })
      )}
    </Box>
  );
}

// =====================================================
// THÀNH PHẦN CHÍNH
// =====================================================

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

  const [showDetailPercent, setShowDetailPercent] =
    useState(false);

  const [viewMode, setViewMode] = useState("table");

  const [chartMetric, setChartMetric] =
    useState("tongCong");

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

    const cacheKey =
      `${namHocKey}_${subjectKey}_${selectedTerm}`;

    // =================================================
    // 1. KIỂM TRA CACHE
    // =================================================

    if (!forceRefresh) {
      const cachedRows = getThongKeForKey(cacheKey);

      if (
        cachedRows !== null &&
        cachedRows !== undefined
      ) {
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
  }, [
    config.hocKy,
    config.mon,
    config.namHoc,
  ]);

  // =====================================================
  // DỮ LIỆU BIỂU ĐỒ
  // =====================================================

  const classRows = rowsToRender.filter(
    (row) => row.type === "class"
  );

  const gradeRows = rowsToRender.filter(
    (row) => row.type === "khoi"
  );

  const schoolRow = rowsToRender.find(
    (row) => row.type === "truong"
  );

  const pieRows = [
    ...gradeRows,
    ...(schoolRow ? [schoolRow] : []),
  ];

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

          <TableCell
            align="center"
            sx={{
              fontWeight,
              minWidth: 65,
            }}
          >
            {renderCount(row.siSo)}
          </TableCell>

          {renderGroup(
            row.lyThuyetT,
            row.lyThuyetHT,
            row.lyThuyetC
          )}

          {renderGroup(
            row.thucHanhT,
            row.thucHanhHT,
            row.thucHanhC
          )}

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
  // GIAO DIỆN
  // =====================================================

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
        p: {
          xs: 0,
          md: 3,
        },
        overflowX: "hidden",
      }}
    >
      <Card
        elevation={4}
        sx={{
          p: { xs: 1.5, md: 3 },
          borderRadius: { xs: 0, md: 3 },
          width: "100%",
          maxWidth: 1400,
          minWidth: 0,
          boxSizing: "border-box",
          mx: "auto",
          ml: 0,
          mt: { xs: 0, md: -3 },
          position: "relative",
        }}
      >
        {/* NHÓM NÚT CÔNG CỤ */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start",
            gap: 0.5,
            mb: 1,
            position: "relative",
            zIndex: 1,
          }}
        >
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

        {/* BỘ ĐIỀU KHIỂN */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: { xs: 1, sm: 2 },
            mb: 3,
            flexWrap: "nowrap",
            width: "100%",
          }}
        >
          <Typography
            fontWeight="bold"
            sx={{ display: { xs: "none", sm: "block" } }}
          >
            Môn:
          </Typography>

          <FormControl size="small" sx={{ minWidth: { xs: 110, sm: 140 } }}>
            <Select
              value={config.mon || "Tin học"}
              onChange={(e) => {
                setConfig((prev) => ({
                  ...prev,
                  mon: e.target.value,
                }));
              }}
            >
              <MenuItem value="Tin học">Tin học</MenuItem>
              <MenuItem value="Công nghệ">Công nghệ</MenuItem>
            </Select>
          </FormControl>

          {/* CHUYỂN ĐỔI BẢNG / BIỂU ĐỒ */}
          <ButtonGroup
            variant="outlined"
            size="small"
            sx={{
              flexShrink: 0,
              "& .MuiButton-root": {
                fontWeight: "bold",
                px: { xs: 1, sm: 1.5 },
                minWidth: { xs: 38, sm: "auto" },
              },
              "& .MuiButton-startIcon": {
                mr: { xs: 0, sm: 0.75 },
                ml: 0,
              },
            }}
          >
            <Button
              startIcon={<TableChartIcon />}
              variant={viewMode === "table" ? "contained" : "outlined"}
              onClick={() => setViewMode("table")}
            >
              <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                Dạng bảng
              </Box>
            </Button>

            <Button
              startIcon={<BarChartIcon />}
              variant={viewMode === "chart" ? "contained" : "outlined"}
              onClick={() => setViewMode("chart")}
            >
              <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                Dạng biểu đồ
              </Box>
            </Button>
          </ButtonGroup>

          {/* MỞ RỘNG TỈ LỆ */}
          {viewMode === "table" && (
            <Tooltip
              title={showDetailPercent ? "Thu gọn cột tỉ lệ" : "Mở rộng cột tỉ lệ"}
              arrow
            >
              <IconButton
                onClick={() => setShowDetailPercent((prev) => !prev)}
                sx={{
                  color: "primary.main",
                  border: "1px solid #90caf9",
                  borderRadius: 2,
                  px: { xs: 0.75, sm: 1.5 },
                  flexShrink: 0,
                  "&:hover": {
                    bgcolor: "#e3f2fd",
                  },
                }}
              >
                {showDetailPercent ? <ExpandLessIcon /> : <ExpandMoreIcon />}

                <Typography
                  variant="body2"
                  fontWeight="bold"
                  sx={{
                    display: { xs: "none", sm: "block" },
                    ml: 0.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  {showDetailPercent ? "Thu gọn %" : "Mở rộng %"}
                </Typography>
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {/* TRẠNG THÁI ĐANG TẢI */}
        {loading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              flexDirection: "column",
              py: 6,
            }}
          >
            <CircularProgress size={32} />

            <Typography sx={{ mt: 1 }}>
              Đang thống kê dữ liệu...
            </Typography>
          </Box>
        ) : rowsToRender.length === 0 ? (
          <Typography
            textAlign="center"
            color="text.secondary"
            py={5}
          >
            Không có dữ liệu thống kê.
          </Typography>
        ) : (
          <>
            {/* =================================================
                CHẾ ĐỘ BẢNG
            ================================================= */}
            {viewMode === "table" && (
              <>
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
                      minWidth: showDetailPercent
                        ? 1500
                        : 1050,
                      border: "1px solid #ccc",
                      "& td, & th": {
                        border: "1px solid #ccc",
                      },
                    }}
                  >
                    <TableHead>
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

                      <TableRow>
                        {renderCategoryHeader(showDetailPercent)}
                        {renderCategoryHeader(showDetailPercent)}
                        {renderCategoryHeader(true)}
                      </TableRow>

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
                      {renderRows(rowsToRender)}
                    </TableBody>
                  </Table>
                </TableContainer>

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
              </>
            )}

            {/* =================================================
                CHẾ ĐỘ BIỂU ĐỒ
            ================================================= */}
            {viewMode === "chart" && (
              <Box>
                {/* CHỌN CHỈ TIÊU */}
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1.5,
                    flexWrap: "wrap",
                    mb: 2,
                    p: 2,
                    bgcolor: "#f4f8fc",
                    borderRadius: 2,
                  }}
                >
                  <Typography fontWeight="bold">
                    Chỉ tiêu thống kê cho các biểu đồ bên dưới:
                  </Typography>

                  <FormControl
                    size="small"
                    sx={{ minWidth: 170 }}
                  >
                    <Select
                      value={chartMetric}
                      onChange={(e) =>
                        setChartMetric(e.target.value)
                      }
                    >
                      <MenuItem value="lyThuyet">
                        Lý thuyết
                      </MenuItem>

                      <MenuItem value="thucHanh">
                        Thực hành
                      </MenuItem>

                      <MenuItem value="tongCong">
                        Tổng cộng
                      </MenuItem>
                    </Select>
                  </FormControl>
                </Box>

                {/* =================================================
                    1. THỐNG KÊ KẾT QUẢ THEO LỚP
                ================================================= */}
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary"
                  sx={{ mt: 3, mb: 1 }}
                >
                  1. Thống kê kết quả theo lớp
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 1 }}
                >
                  So sánh số lượng học sinh Tốt, Hoàn thành và Chưa hoàn thành ở từng lớp.
                </Typography>

                <ChartLegend />

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      md: "repeat(3, minmax(0, 1fr))",
                    },
                    gap: 2,
                    alignItems: "stretch",
                  }}
                >
                  {/* LÝ THUYẾT */}
                  <Card
                    variant="outlined"
                    sx={{
                      p: { xs: 1.5, sm: 2 },
                      borderRadius: 2,
                      minWidth: 0,
                      borderTop: `4px solid ${CHART_COLORS.blue}`,
                    }}
                  >
                    <Typography
                      fontWeight="bold"
                      color="primary"
                      textAlign="center"
                      sx={{ mb: 2 }}
                    >
                      LÝ THUYẾT
                    </Typography>

                    <GroupedBarChart
                      rows={classRows}
                      metric="lyThuyet"
                    />
                  </Card>

                  {/* THỰC HÀNH */}
                  <Card
                    variant="outlined"
                    sx={{
                      p: { xs: 1.5, sm: 2 },
                      borderRadius: 2,
                      minWidth: 0,
                      borderTop: `4px solid ${CHART_COLORS.HT}`,
                    }}
                  >
                    <Typography
                      fontWeight="bold"
                      color="warning.dark"
                      textAlign="center"
                      sx={{ mb: 2 }}
                    >
                      THỰC HÀNH
                    </Typography>

                    <GroupedBarChart
                      rows={classRows}
                      metric="thucHanh"
                    />
                  </Card>

                  {/* TỔNG CỘNG */}
                  <Card
                    variant="outlined"
                    sx={{
                      p: { xs: 1.5, sm: 2 },
                      borderRadius: 2,
                      minWidth: 0,
                      borderTop: `4px solid ${CHART_COLORS.T}`,
                    }}
                  >
                    <Typography
                      fontWeight="bold"
                      color="success.dark"
                      textAlign="center"
                      sx={{ mb: 2 }}
                    >
                      TỔNG CỘNG
                    </Typography>

                    <GroupedBarChart
                      rows={classRows}
                      metric="tongCong"
                    />
                  </Card>
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* =================================================
                    2. BIỂU ĐỒ TRÒN
                ================================================= */}
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary"
                  sx={{ mb: 2 }}
                >
                  2. Cơ cấu kết quả theo khối và toàn trường
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  Chỉ tiêu đang xem:{" "}
                  <b>{METRICS[chartMetric].label}</b>
                </Typography>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2, minmax(0, 1fr))",
                      lg: "repeat(3, minmax(0, 1fr))",
                    },
                    gap: 2,
                  }}
                >
                  {pieRows.map((row) => (
                    <PieChart
                      key={row.label}
                      row={row}
                      metric={chartMetric}
                    />
                  ))}
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* =================================================
                    3. XẾP HẠNG
                ================================================= */}
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary"
                  sx={{ mb: 2 }}
                >
                  3. Xếp hạng lớp theo tỷ lệ Tốt
                </Typography>

                <Card
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2 }}
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    Xếp hạng theo tỷ lệ số học sinh Tốt trên sĩ số lớp.
                    Chỉ tiêu: <b>{METRICS[chartMetric].label}</b>.
                  </Typography>

                  <RankingChart
                    rows={classRows}
                    metric={chartMetric}
                  />
                </Card>

                <Divider sx={{ my: 3 }} />

                {/* =================================================
                    4. CƠ CẤU 100%
                ================================================= */}
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary"
                  sx={{ mb: 2 }}
                >
                  4. Tỷ lệ Tốt – HT – Chưa HT theo lớp
                </Typography>

                <Card
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2 }}
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    Tỷ lệ được tính trên tổng số kết quả đã phân loại
                    của từng lớp.
                    Chỉ tiêu: <b>{METRICS[chartMetric].label}</b>.
                  </Typography>

                  <StackedBarChart
                    rows={classRows}
                    metric={chartMetric}
                  />
                </Card>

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
              </Box>
            )}
          </>
        )}
      </Card>
    </Box>
  );
}
