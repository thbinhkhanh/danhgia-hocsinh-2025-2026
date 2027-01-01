import React, {
  useState,
  useEffect,
  useContext,
  useCallback,
} from "react";

// ================= MUI =================
import {
  Box,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
  Snackbar,
  Alert,
} from "@mui/material";

// ================= ICONS =================
import {
  Delete,
  FileDownload,
  AssessmentRounded,
  RefreshRounded,
  PeopleAltRounded,
  FactCheckRounded,
} from "@mui/icons-material";

import DeleteDataClassesDialog from "../dialog/DeleteDataClassesDialog";
import DeleteStudentConfirmDialog from "../dialog/DeleteStudentConfirmDialog";
import ConfirmExportExcelDialog from "../dialog/ConfirmExportExcelDialog";

// ================= FIREBASE =================
import { db } from "../firebase";
import {
  collection,
  getDocs,
  doc,
  writeBatch,
  deleteField,
} from "firebase/firestore";

// ================= CONTEXT =================
import { ConfigContext } from "../context/ConfigContext";
import { useSelectedClass } from "../context/SelectedClassContext";

// ================= UTILS =================
import { exportKetQuaExcel } from "../utils/exportKetQuaExcel";

// ================= CONSTANTS =================
const ACTIVITY_TYPES = [
  { value: "kiemtrabaicu", label: "Kiểm tra bài cũ" },
  { value: "phieuhoc", label: "Phiếu học tập" },
  { value: "baitaptuan", label: "Bài tập tuần" },
  { value: "ktdk", label: "Kiểm tra định kì" },
  { value: "ontap", label: "Ôn tập" },
  { value: "khobau", label: "Đi tìm kho báu" },
  { value: "dautruong", label: "Đấu trường tri thức" },
];

const HOC_KY_OPTIONS = [
  { label: "Giữa kỳ I", code: "GKI" },
  { label: "Cuối kỳ I", code: "CKI" },
  { label: "Giữa kỳ II", code: "GKII" },
  { label: "Cuối năm", code: "CN" },
];

const HOC_KY_MAP = {
  "Giữa kỳ I": "GKI",
  "Cuối kỳ I": "CKI",
  "Giữa kỳ II": "GKII",
  "Cuối năm": "CN",
};

const WEEK_OPTIONS = Array.from({ length: 35 }, (_, idx) => idx + 1);

// ================= QUY ĐỔI ĐIỂM =================
const toScale10 = (val) => {
  if (val === "" || val === null || val === undefined) return "";

  const num = Number(val);
  if (!Number.isFinite(num)) return val;

  const score = num > 10 ? num / 10 : num;

  return Math.round(score * 2) / 2;
};

// ================= LẤY DỮ LIỆU THEO LOẠI HOẠT ĐỘNG =================
const getNodeByActivityType = (
  d,
  subjectKey,
  hocKyCode,
  week,
  type
) => {
  switch (type) {
    case "kiemtrabaicu":
      return d?.[subjectKey]?.ktbc?.[`tuan_${week}`] || {};

    case "phieuhoc":
      return d?.[subjectKey]?.phieuhoc?.[`tuan_${week}`] || {};

    case "baitaptuan":
      return d?.[subjectKey]?.dgtx?.[`tuan_${week}`] || {};

    case "ktdk":
      return d?.[subjectKey]?.ktdk?.[hocKyCode] || {};

    case "ontap":
      return d?.[subjectKey]?.ontap?.[hocKyCode] || {};

    case "khobau":
      return (
        d?.[subjectKey]?.game?.[`tuan_${week}`] ||
        d?.[subjectKey]?.diTimKhoBau?.[`tuan_${week}`] ||
        d?.[subjectKey]?.khoBau?.[`tuan_${week}`] ||
        {}
      );

    case "dautruong":
      return (
        d?.[subjectKey]?.dauTruong?.[`tuan_${week}`] ||
        d?.[subjectKey]?.dauTruongTriThuc?.[`tuan_${week}`] ||
        {}
      );

    default:
      return {};
  }
};

// ================= CHUYỂN DỮ LIỆU THÀNH DÒNG =================
const mapNodeToRow = (docSnap, subjectKey, hocKyCode, week, type) => {
  const d = docSnap.data() || {};

  const node = getNodeByActivityType(
    d,
    subjectKey,
    hocKyCode,
    week,
    type
  );

  let diem = "";

  if (type === "baitaptuan") {
    diem = toScale10(node.TN_diem ?? node.diem ?? "");
  } else if (type === "kiemtrabaicu") {
    diem = toScale10(node.TN_diem ?? node.diem ?? "");
  } else if (type === "phieuhoc") {
    diem = toScale10(node.diem ?? node.TN_diem ?? "");
  } else if (type === "ktdk" || type === "ontap") {
    diem = node.lyThuyet ?? node.diem ?? "";
  } else if (type === "khobau") {
    diem = toScale10(
      node.GAME_diem ?? node.diem ?? node.TN_diem ?? ""
    );
  } else if (type === "dautruong") {
    diem = node.DT_diem ?? node.diem ?? node.TN_diem ?? "";
  } else {
    diem = node.diem ?? node.TN_diem ?? node.lyThuyet ?? "";
  }

  return {
    docId: docSnap.id,
    hoVaTen: d.hoVaTen || node.tenHS || "",
    diem,
    ngayHienThi: node.ngayLam ?? node.ngayKiemTra ?? node.ngay ?? "",
    soLanLam: node.soLanLam ?? "",
    thoiGianLamBai: node.thoiGianLamBai ?? "",
    phanTram:
      node.phanTram ??
      node.lyThuyetPhanTram ??
      (type === "khobau"
        ? node.GAME_diem ?? ""
        : type === "dautruong"
        ? node.DT_diem ?? ""
        : ""),
    trangThai:
      type === "khobau"
        ? node.GAME_status ?? ""
        : type === "dautruong"
        ? node.DT_status ?? ""
        : "",
  };
};

// ================= TẠO DỮ LIỆU RESET =================
const buildClearUpdatesByType = (
  subjectKey,
  hocKyCode,
  week,
  type
) => {
  switch (type) {
    case "kiemtrabaicu":
      return {
        [`${subjectKey}.ktbc.tuan_${week}`]: deleteField(),
      };

    case "phieuhoc":
      return {
        [`${subjectKey}.phieuhoc.tuan_${week}`]: deleteField(),
      };

    case "baitaptuan":
      return {
        [`${subjectKey}.dgtx.tuan_${week}.TN_diem`]: null,
        [`${subjectKey}.dgtx.tuan_${week}.TN_status`]: "",
        [`${subjectKey}.dgtx.tuan_${week}.thoiGianLamBai`]: null,
      };

    case "ontap":
      return {
        [`${subjectKey}.ontap.${hocKyCode}`]: deleteField(),
      };

    case "ktdk":
      return {
        [`${subjectKey}.ktdk.${hocKyCode}.lyThuyet`]: null,
        [`${subjectKey}.ktdk.${hocKyCode}.lyThuyetPhanTram`]: null,
        [`${subjectKey}.ktdk.${hocKyCode}.ngayKiemTra`]: null,
        [`${subjectKey}.ktdk.${hocKyCode}.thoiGianLamBai`]: null,
      };

    case "khobau":
      return {
        [`${subjectKey}.game.tuan_${week}`]: deleteField(),
        [`${subjectKey}.diTimKhoBau.tuan_${week}`]: deleteField(),
        [`${subjectKey}.khoBau.tuan_${week}`]: deleteField(),
      };

    case "dautruong":
      return {
        [`${subjectKey}.dauTruong.tuan_${week}`]: deleteField(),
        [`${subjectKey}.dauTruongTriThuc.tuan_${week}`]: deleteField(),
      };

    default:
      return {};
  }
};

// ================= COMPONENT =================
export default function TongHopKQ() {
  // ================= CONTEXT =================
  const { config } = useContext(ConfigContext);

  const {
    classes: classesList,
    selectedClass,
  } = useSelectedClass();

  const namHocKey = (
    config?.namHoc || "2026-2027"
  ).replace(/-/g, "_");

  // ================= FILTER STATE =================
  const [selectedLop, setSelectedLop] = useState(
    selectedClass || ""
  );

  const [selectedMon, setSelectedMon] = useState("Tin học");
  const [activityType, setActivityType] = useState("ktdk");

  const [selectedHocKy, setSelectedHocKy] = useState(
    config?.hocKy || "Giữa kỳ I"
  );

  const [selectedWeek, setSelectedWeek] = useState(
    Number(config?.tuan) || 1
  );

  const [results, setResults] = useState([]);

  // ================= ĐỒNG BỘ CONTEXT =================
  useEffect(() => {
    if (selectedClass) {
      setSelectedLop(selectedClass);
    }
  }, [selectedClass]);

  useEffect(() => {
    if (config?.hocKy) {
      setSelectedHocKy(config.hocKy);
    }
  }, [config?.hocKy]);

  useEffect(() => {
    if (config?.tuan) {
      setSelectedWeek(Number(config.tuan) || 1);
    }
  }, [config?.tuan]);

  const isSemesterBased =
    activityType === "ontap" || activityType === "ktdk";

  // ================= LOADING =================
  const [loading, setLoading] = useState(false);

  // ================= SNACKBAR =================
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("success");

  // ================= DIALOG =================
  const [openExportDialog, setOpenExportDialog] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [hoverRow, setHoverRow] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [openDeleteRow, setOpenDeleteRow] = useState(false);

  // ================= STYLE ICON BUTTON =================
  const circleIconStyle = {
    bgcolor: "#fff",
    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.12)",
    border: "1px solid #e2e8f0",
    width: 38,
    height: 38,
    "& svg": {
      fontSize: 20,
    },
    "&:hover": {
      bgcolor: "#eaf3ff",
    },
  };

  // ================= TẢI KẾT QUẢ =================
  const loadResults = useCallback(
    async ({ showRefreshToast = false } = {}) => {
      if (!selectedLop || !selectedMon) return;
      if (isSemesterBased && !selectedHocKy) return;
      if (!isSemesterBased && !selectedWeek) return;

      setLoading(true);

      try {
        const classKey = selectedLop.replace(/\./g, "_");

        const subjectKey =
          selectedMon === "Công nghệ"
            ? "CongNghe"
            : "TinHoc";

        const hocKyCode = HOC_KY_MAP[selectedHocKy] || "";

        const currentTypeLabel =
          ACTIVITY_TYPES.find(
            (item) => item.value === activityType
          )?.label || activityType;

        const colRef = collection(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH"
        );

        const snapshot = await getDocs(colRef);

        if (snapshot.empty) {
          setResults([]);
          setSnackbarSeverity("warning");
          setSnackbarMessage(
            `Không có dữ liệu "${currentTypeLabel}" của lớp ${selectedLop}`
          );
          setSnackbarOpen(true);
          setLoading(false);
          return;
        }

        const data = snapshot.docs.map((docSnap) =>
          mapNodeToRow(
            docSnap,
            subjectKey,
            hocKyCode,
            selectedWeek,
            activityType
          )
        );

        // Sắp xếp tên theo chuẩn tiếng Việt
        const compareVietnameseName = (a, b) => {
          const namePartsA = (a.hoVaTen || "")
            .trim()
            .split(" ")
            .reverse();

          const namePartsB = (b.hoVaTen || "")
            .trim()
            .split(" ")
            .reverse();

          const len = Math.max(
            namePartsA.length,
            namePartsB.length
          );

          for (let i = 0; i < len; i++) {
            const cmp = (namePartsA[i] || "")
              .toLowerCase()
              .localeCompare(
                (namePartsB[i] || "").toLowerCase(),
                "vi"
              );

            if (cmp !== 0) return cmp;
          }

          return 0;
        };

        data.sort(compareVietnameseName);

        setResults(
          data.map((item, idx) => ({
            stt: idx + 1,
            ...item,
          }))
        );

        if (showRefreshToast) {
          const scopeLabel = isSemesterBased
            ? selectedHocKy
            : `Tuần ${selectedWeek}`;

          setSnackbarSeverity("info");
          setSnackbarMessage(
            `Đã làm mới dữ liệu lớp ${selectedLop} - ${selectedMon} (${currentTypeLabel} - ${scopeLabel})`
          );
          setSnackbarOpen(true);
        }
      } catch (err) {
        console.error("❌ Lỗi khi load kết quả:", err);

        setResults([]);
        setSnackbarSeverity("error");
        setSnackbarMessage("❌ Lỗi khi load kết quả!");
        setSnackbarOpen(true);
      }

      setLoading(false);
    },
    [
      selectedLop,
      selectedMon,
      isSemesterBased,
      selectedHocKy,
      selectedWeek,
      activityType,
      namHocKey,
    ]
  );

  // ================= TỰ ĐỘNG TẢI KHI ĐỔI BỘ LỌC =================
  useEffect(() => {
    if (!selectedLop || !selectedMon) return;
    if (isSemesterBased && !selectedHocKy) return;
    if (!isSemesterBased && !selectedWeek) return;

    loadResults();
  }, [
    selectedLop,
    selectedMon,
    activityType,
    selectedHocKy,
    selectedWeek,
    isSemesterBased,
    loadResults,
  ]);

  // ================= RESET MỘT HỌC SINH =================
  const handleResetStudent = async (student) => {
    if (!student) return;

    const classKey = selectedLop.replace(/\./g, "_");

    const subjectKey =
      selectedMon === "Công nghệ"
        ? "CongNghe"
        : "TinHoc";

    const hocKyCode = HOC_KY_MAP?.[selectedHocKy] || "";

    const docRef = doc(
      db,
      `DATA_${namHocKey}`,
      classKey,
      "HOCSINH",
      student.docId
    );

    setResults((prev) =>
      prev.map((r) =>
        r.docId === student.docId
          ? {
              ...r,
              diem: "",
              ngayHienThi: "",
              soLanLam: "",
              thoiGianLamBai: "",
              phanTram: "",
              trangThai: "",
            }
          : r
      )
    );

    setSnackbarSeverity("success");
    setSnackbarMessage("🧹 Đã reset dữ liệu học sinh!");
    setSnackbarOpen(true);

    setOpenDeleteRow(false);
    setDeleteItem(null);

    const batch = writeBatch(db);

    const updates = buildClearUpdatesByType(
      subjectKey,
      hocKyCode,
      selectedWeek,
      activityType
    );

    batch.update(docRef, updates);

    try {
      await batch.commit();
    } catch (err) {
      console.error("RESET FAIL:", err);

      setSnackbarSeverity("error");
      setSnackbarMessage("❌ Reset thất bại trên server!");
      setSnackbarOpen(true);
    }
  };

  // ================= RESET NHIỀU LỚP =================
  const handleResetMultipleClasses = async (selectedClasses) => {
    try {
      setResults([]);

      setSnackbarSeverity("success");
      setSnackbarMessage("🧹 Đang reset dữ liệu...");
      setSnackbarOpen(true);

      const subjectKey =
        selectedMon === "Công nghệ"
          ? "CongNghe"
          : "TinHoc";

      const hocKyCode = HOC_KY_MAP?.[selectedHocKy] || "";

      if (!selectedClasses?.length) return;

      const classKeys = selectedClasses.map((lop) =>
        lop.replace(/\./g, "_")
      );

      const snapshots = await Promise.all(
        classKeys.map((classKey) =>
          getDocs(
            collection(
              db,
              `DATA_${namHocKey}`,
              classKey,
              "HOCSINH"
            )
          )
        )
      );

      const updatesTasks = [];

      snapshots.forEach((snapshot, index) => {
        const classKey = classKeys[index];

        snapshot.docs.forEach((docSnap) => {
          const docRef = doc(
            db,
            `DATA_${namHocKey}`,
            classKey,
            "HOCSINH",
            docSnap.id
          );

          const updates = buildClearUpdatesByType(
            subjectKey,
            hocKyCode,
            selectedWeek,
            activityType
          );

          updatesTasks.push({
            docRef,
            updates,
          });
        });
      });

      const CHUNK_SIZE = 450;
      const commitTasks = [];

      for (
        let i = 0;
        i < updatesTasks.length;
        i += CHUNK_SIZE
      ) {
        const batch = writeBatch(db);

        updatesTasks
          .slice(i, i + CHUNK_SIZE)
          .forEach(({ docRef, updates }) => {
            batch.update(docRef, updates);
          });

        commitTasks.push(batch.commit());
      }

      await Promise.all(commitTasks);

      setSnackbarSeverity("success");
      setSnackbarMessage("✅ Reset dữ liệu hoàn tất!");
      setSnackbarOpen(true);
    } catch (err) {
      console.error("RESET MULTI FAIL:", err);

      setSnackbarSeverity("error");
      setSnackbarMessage("❌ Reset dữ liệu thất bại!");
      setSnackbarOpen(true);
    }
  };

  // ================= XUẤT EXCEL =================
  const handleExportExcel = () => {
    setOpenExportDialog(true);
  };

  const handleConfirmExport = () => {
    setOpenExportDialog(false);

    if (!results || results.length === 0) {
      setSnackbarSeverity("error");
      setSnackbarMessage("Không có dữ liệu để xuất Excel!");
      setSnackbarOpen(true);
      return;
    }

    const scopeLabel = isSemesterBased
      ? selectedHocKy
      : `Tuần ${selectedWeek}`;

    exportKetQuaExcel(
      results,
      selectedLop,
      selectedMon,
      scopeLabel
    );

    setSnackbarSeverity("success");
    setSnackbarMessage("✅ Xuất file Excel thành công!");
    setSnackbarOpen(true);
  };

  // ================= SNACKBAR STYLE =================
  const snackbarStyleMap = {
    success: {
      backgroundColor: "#2e7d32",
      color: "#fff",
      fontWeight: "bold",
    },
    error: {
      backgroundColor: "#d32f2f",
      color: "#fff",
      fontWeight: "bold",
    },
    warning: {
      backgroundColor: "#ed6c02",
      color: "#fff",
      fontWeight: "bold",
    },
    info: {
      backgroundColor: "#0288d1",
      color: "#fff",
      fontWeight: "bold",
    },
  };

  const canRefresh =
    !loading &&
    Boolean(selectedLop) &&
    Boolean(selectedMon) &&
    (isSemesterBased
      ? Boolean(selectedHocKy)
      : Boolean(selectedWeek));

  // ================= THỐNG KÊ HIỂN THỊ =================
  const filteredResults = results.filter(
    (r) =>
      r.diem !== "" &&
      r.diem !== null &&
      r.diem !== undefined
  );

  const totalStudents = results.length;
  const completedStudents = filteredResults.length;

  const displayData =
    completedStudents > 0
      ? filteredResults.map((item, idx) => ({
          ...item,
          stt: idx + 1,
        }))
      : Array.from({ length: 5 }, (_, i) => ({
          stt: i + 1,
          hoVaTen: "",
          diem: "",
          soLanLam: "",
          thoiGianLamBai: "",
          ngayHienThi: "",
        }));

  const currentTypeLabel =
    ACTIVITY_TYPES.find(
      (item) => item.value === activityType
    )?.label || activityType;

  const currentScopeLabel = isSemesterBased
    ? selectedHocKy
    : `Tuần ${selectedWeek}`;

  // ================= GIAO DIỆN =================
  return (
    <Box
      sx={{
        minHeight: "calc(100vh - 44px)",
        bgcolor: "#f3f6fb",
        p: {
          xs: 1.5,
          sm: 2,
          md: 3,
        },
        fontFamily: '"Segoe UI", Arial, sans-serif',
      }}
    >
      <Box
        sx={{
          maxWidth: 1600,
          mx: "auto",
          width: "100%",
        }}
      >
        {/* ================= HEADER ================= */}
        <Paper
          elevation={0}
          sx={{
            p: {
              xs: 2,
              sm: 2.5,
              md: 3,
            },
            mb: 2,
            borderRadius: 3,
            border: "1px solid #e5eaf2",
            background:
              "linear-gradient(135deg, #ffffff 0%, #f5f9ff 100%)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                minWidth: 0,
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 2.5,
                  bgcolor: "#e8f1ff",
                  color: "#1976d2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <AssessmentRounded sx={{ fontSize: 30 }} />
              </Box>

              <Box>
                <Typography
                  sx={{
                    fontSize: {
                      xs: 18,
                      sm: 21,
                      md: 23,
                    },
                    fontWeight: 800,
                    color: "#174a80",
                    lineHeight: 1.3,
                  }}
                >
                  KẾT QUẢ KIỂM TRA
                </Typography>

                <Typography
                  sx={{
                    mt: 0.4,
                    fontSize: 13,
                    color: "#64748b",
                  }}
                >
                  Tổng hợp và quản lý kết quả học tập của học sinh
                </Typography>
              </Box>
            </Box>

            {/* CÁC NÚT THAO TÁC */}
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
            >
              <Tooltip title="Xuất kết quả Excel">
                <IconButton
                  onClick={handleExportExcel}
                  sx={{
                    ...circleIconStyle,
                    color: "#1976d2",
                  }}
                >
                  <FileDownload />
                </IconButton>
              </Tooltip>

              <Tooltip title="Xóa dữ liệu nhiều lớp">
                <IconButton
                  onClick={() => setDeleteDialogOpen(true)}
                  sx={{
                    ...circleIconStyle,
                    color: "#d32f2f",
                    "&:hover": {
                      bgcolor: "#ffebee",
                      color: "#c62828",
                    },
                  }}
                >
                  <Delete />
                </IconButton>
              </Tooltip>

              <Tooltip title="Tải lại dữ liệu">
                <span>
                  <IconButton
                    disabled={!canRefresh}
                    onClick={() =>
                      loadResults({ showRefreshToast: true })
                    }
                    sx={{
                      ...circleIconStyle,
                      color: "#0288d1",
                      "&:hover": {
                        bgcolor: "#e1f5fe",
                        color: "#0277bd",
                      },
                      "&.Mui-disabled": {
                        bgcolor: "#f1f5f9",
                        color: "#cbd5e1",
                      },
                    }}
                  >
                    <RefreshRounded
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
            </Stack>
          </Box>
        </Paper>

        {/* ================= BỘ LỌC ================= */}
        <Paper
          elevation={0}
          sx={{
            p: {
              xs: 2,
              sm: 2.5,
            },
            mb: 2,
            borderRadius: 3,
            border: "1px solid #e5eaf2",
            bgcolor: "#fff",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              mb: 2,
            }}
          >
            <FactCheckRounded
              sx={{
                color: "#1976d2",
                fontSize: 22,
              }}
            />

            <Typography
              sx={{
                fontWeight: 750,
                color: "#334155",
                fontSize: 15,
              }}
            >
              ĐIỀU KIỆN THỐNG KÊ
            </Typography>
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                sm: "repeat(2, minmax(0, 1fr))",
                md: "repeat(4, minmax(0, 1fr))",
              },
              gap: 1.5,
            }}
          >
            <TextField
              select
              fullWidth
              label="Lớp"
              value={selectedLop}
              onChange={(e) => setSelectedLop(e.target.value)}
              size="small"
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  bgcolor: "#fff",
                },
              }}
            >
              {classesList.map((lop) => (
                <MenuItem key={lop} value={lop}>
                  {lop}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              fullWidth
              label="Môn học"
              value={selectedMon}
              onChange={(e) => setSelectedMon(e.target.value)}
              size="small"
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  bgcolor: "#fff",
                },
              }}
            >
              {["Tin học", "Công nghệ"].map((mon) => (
                <MenuItem key={mon} value={mon}>
                  {mon}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              fullWidth
              label="Loại hoạt động"
              value={activityType}
              onChange={(e) => setActivityType(e.target.value)}
              size="small"
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  bgcolor: "#fff",
                },
              }}
            >
              {ACTIVITY_TYPES.map((item) => (
                <MenuItem
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </MenuItem>
              ))}
            </TextField>

            {isSemesterBased ? (
              <TextField
                select
                fullWidth
                label="Học kỳ"
                value={selectedHocKy}
                onChange={(e) =>
                  setSelectedHocKy(e.target.value)
                }
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    bgcolor: "#fff",
                  },
                }}
              >
                {HOC_KY_OPTIONS.map((hk) => (
                  <MenuItem
                    key={hk.code}
                    value={hk.label}
                  >
                    {hk.label}
                  </MenuItem>
                ))}
              </TextField>
            ) : (
              <TextField
                select
                fullWidth
                label="Tuần học"
                value={selectedWeek}
                onChange={(e) =>
                  setSelectedWeek(Number(e.target.value))
                }
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    bgcolor: "#fff",
                  },
                }}
              >
                {WEEK_OPTIONS.map((week) => (
                  <MenuItem key={week} value={week}>
                    Tuần {week}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
        </Paper>

        {/* ================= BẢNG KẾT QUẢ ================= */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: 3,
            border: "1px solid #e5eaf2",
            bgcolor: "#fff",
            overflow: "hidden",
          }}
        >
          {/* HEADER BẢNG */}
          <Box
            sx={{
              p: {
                xs: 1.5,
                sm: 2,
              },
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 1,
              borderBottom: "1px solid #e5eaf2",
            }}
          >
            <Box>
              <Typography
                sx={{
                  fontSize: 16,
                  fontWeight: 750,
                  color: "#334155",
                }}
              >
                DANH SÁCH KẾT QUẢ
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: "#64748b",
                  mt: 0.3,
                }}
              >
                {selectedLop || "Chưa chọn lớp"} · {selectedMon} ·{" "}
                {currentTypeLabel} · {currentScopeLabel}
              </Typography>
            </Box>

            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 650,
                color: "#1976d2",
                bgcolor: "#eaf3ff",
                px: 1.5,
                py: 0.7,
                borderRadius: 5,
              }}
            >
              {completedStudents}/{totalStudents} học sinh
            </Typography>
          </Box>

          {loading ? (
            <Box
              sx={{
                minHeight: 260,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <CircularProgress size={34} />

              <Typography
                sx={{
                  fontSize: 13,
                  color: "#64748b",
                }}
              >
                Đang tải dữ liệu kết quả...
              </Typography>
            </Box>
          ) : (
            <TableContainer
              sx={{
                width: "100%",
                maxHeight: "calc(100vh - 390px)",
                minHeight: 260,
                overflowX: "auto",
                "&::-webkit-scrollbar": {
                  height: 8,
                  width: 8,
                },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "#cbd5e1",
                  borderRadius: 5,
                },
              }}
            >
              <Table
                size="small"
                stickyHeader
                sx={{
                  minWidth: activityType === "ontap" ? 850 : 760,
                  borderCollapse: "separate",
                  borderSpacing: 0,
                }}
              >
                <TableHead>
                  <TableRow>
                    {[
                      { label: "STT", width: 60 },
                      { label: "HỌ VÀ TÊN", width: 220 },
                      { label: "ĐIỂM", width: 85 },
                      ...(activityType === "ontap"
                        ? [{ label: "SỐ LẦN", width: 85 }]
                        : []),
                      { label: "THỜI GIAN", width: 110 },
                      { label: "NGÀY", width: 120 },
                      { label: "XÓA", width: 65 },
                    ].map((col) => (
                      <TableCell
                        key={col.label}
                        align="center"
                        sx={{
                          width: col.width,
                          minWidth: col.width,
                          bgcolor: "#1976d2",
                          color: "#fff",
                          fontWeight: 750,
                          fontSize: 12,
                          py: 1.4,
                          borderBottom: "none",
                          whiteSpace: "nowrap",
                          zIndex: 2,
                        }}
                      >
                        {col.label}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {displayData.map((r, index) => {
                    const hasData =
                      r.diem !== "" &&
                      r.diem !== null &&
                      r.diem !== undefined;

                    const isHovered =
                      hasData && hoverRow === r.docId;

                    return (
                      <TableRow
                        key={r.docId || r.stt}
                        onMouseEnter={() =>
                          hasData && setHoverRow(r.docId)
                        }
                        onMouseLeave={() => setHoverRow(null)}
                        sx={{
                          bgcolor: isHovered
                            ? "#eaf3ff"
                            : index % 2 === 0
                            ? "#fff"
                            : "#f8fafc",
                          transition: "background-color 0.15s",
                          "&:hover": {
                            bgcolor: hasData
                              ? "#eaf3ff"
                              : undefined,
                          },
                        }}
                      >
                        <TableCell
                          align="center"
                          sx={{
                            py: 1.15,
                            borderBottom: "1px solid #edf1f7",
                            color: "#64748b",
                            fontSize: 13,
                          }}
                        >
                          {r.stt}
                        </TableCell>

                        <TableCell
                          sx={{
                            py: 1.15,
                            borderBottom: "1px solid #edf1f7",
                            color: "#334155",
                            fontSize: 13,
                            fontWeight: hasData ? 600 : 400,
                          }}
                        >
                          {r.hoVaTen?.toUpperCase()}
                        </TableCell>

                        <TableCell
                          align="center"
                          sx={{
                            py: 1.15,
                            borderBottom: "1px solid #edf1f7",
                            color: hasData ? "#1976d2" : "#94a3b8",
                            fontSize: 14,
                            fontWeight: 800,
                          }}
                        >
                          {r.diem}
                        </TableCell>

                        {activityType === "ontap" && (
                          <TableCell
                            align="center"
                            sx={{
                              py: 1.15,
                              borderBottom: "1px solid #edf1f7",
                              color: "#475569",
                              fontSize: 13,
                            }}
                          >
                            {r.soLanLam}
                          </TableCell>
                        )}

                        <TableCell
                          align="center"
                          sx={{
                            py: 1.15,
                            borderBottom: "1px solid #edf1f7",
                            color: "#475569",
                            fontSize: 13,
                          }}
                        >
                          {r.thoiGianLamBai}
                        </TableCell>

                        <TableCell
                          align="center"
                          sx={{
                            py: 1.15,
                            borderBottom: "1px solid #edf1f7",
                            color: "#475569",
                            fontSize: 13,
                          }}
                        >
                          {r.ngayHienThi}
                        </TableCell>

                        <TableCell
                          align="center"
                          sx={{
                            py: 0.5,
                            borderBottom: "1px solid #edf1f7",
                          }}
                        >
                          {hasData && (
                            <Tooltip title="Xóa kết quả học sinh">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setDeleteItem({
                                    docId: r.docId,
                                    hoVaTen: r.hoVaTen,
                                  });

                                  setOpenDeleteRow(true);
                                }}
                                sx={{
                                  opacity: {
                                    xs: 1,
                                    sm: isHovered ? 1 : 0,
                                  },
                                  color: "#d32f2f",
                                  transition: "0.2s",
                                  "&:hover": {
                                    bgcolor: "#ffebee",
                                  },
                                }}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* FOOTER BẢNG */}
          {!loading && (
            <Box
              sx={{
                px: 2,
                py: 1.3,
                borderTop: "1px solid #e5eaf2",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 1,
                bgcolor: "#fbfdff",
              }}
            >
              <Typography
                sx={{
                  fontSize: 12,
                  color: "#64748b",
                }}
              >
                Hiển thị {completedStudents} học sinh có kết quả
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: "#64748b",
                }}
              >
                Năm học {config?.namHoc || "2026-2027"}
              </Typography>
            </Box>
          )}
        </Paper>

        {/* ================= SNACKBAR ================= */}
        <Snackbar
          open={snackbarOpen}
          autoHideDuration={3000}
          onClose={() => setSnackbarOpen(false)}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right",
          }}
        >
          <Alert
            onClose={() => setSnackbarOpen(false)}
            severity={snackbarSeverity}
            sx={{
              width: "100%",
              ...snackbarStyleMap[snackbarSeverity],
              "& .MuiAlert-icon": {
                color: "#fff",
              },
            }}
          >
            {snackbarMessage}
          </Alert>
        </Snackbar>

        {/* ================= DIALOG XUẤT EXCEL ================= */}
        <ConfirmExportExcelDialog
          open={openExportDialog}
          title="Xuất Excel"
          content={`Bạn có muốn xuất kết quả lớp ${selectedLop} ra file Excel không?`}
          onClose={() => setOpenExportDialog(false)}
          onConfirm={handleConfirmExport}
        />

        {/* ================= DIALOG XÓA NHIỀU LỚP ================= */}
        <DeleteDataClassesDialog
          open={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          classesList={classesList}
          selectedLop={selectedLop}
          hocKi={selectedHocKy}
          setHocKi={setSelectedHocKy}
          examType={activityType}
          onConfirmDelete={async (selectedClasses) => {
            setDeleteDialogOpen(false);

            if (
              !selectedClasses ||
              selectedClasses.length === 0
            ) {
              return;
            }

            await handleResetMultipleClasses(selectedClasses);
          }}
        />

        {/* ================= DIALOG XÓA HỌC SINH ================= */}
        <DeleteStudentConfirmDialog
          open={openDeleteRow}
          student={deleteItem}
          onClose={() => {
            setOpenDeleteRow(false);
            setDeleteItem(null);
          }}
          onConfirm={handleResetStudent}
        />
      </Box>
    </Box>
  );
}