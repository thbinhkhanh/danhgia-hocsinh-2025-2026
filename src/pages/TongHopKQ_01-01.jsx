import React, { useState, useEffect, useContext, useCallback } from "react";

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

import { useNavigate } from "react-router-dom";

// ================= ICONS =================
import { Delete, FileDownload } from "@mui/icons-material";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from "@mui/icons-material/Refresh";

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

const toScale10 = (val) => {
  if (val === "" || val === null || val === undefined) return "";

  const num = Number(val);
  if (!Number.isFinite(num)) return val;

  // Quy đổi về thang 10
  const score = num > 10 ? num / 10 : num;

  // Làm tròn theo bước 0.5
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

    // ÔN TẬP: TinHoc.ontap.CKI hoặc CongNghe.ontap.CKI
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

// Chuẩn hóa các trường hiển thị cho từng loại (bài tập tuần quy đổi thang điểm 10)
const mapNodeToRow = (docSnap, subjectKey, hocKyCode, week, type) => {
  const d = docSnap.data() || {};
  const node = getNodeByActivityType(d, subjectKey, hocKyCode, week, type);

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
    // Hiển thị điểm thực tế đã lưu, không quy đổi thang 10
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

// Tạo object cập nhật xóa dữ liệu theo từng loại
// Tạo object cập nhật xóa dữ liệu theo từng loại
const buildClearUpdatesByType = (subjectKey, hocKyCode, week, type) => {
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

    // ÔN TẬP: xóa đúng node ontap của học kỳ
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

export default function TongHopKQ() {
  const navigate = useNavigate();

  // ================= CONTEXT =================
  const { config } = useContext(ConfigContext);

  const {
    classes: classesList,
    selectedClass,
  } = useSelectedClass();

  // Lớp được chọn riêng trong TongHopKQ
  const [selectedLop, setSelectedLop] = useState(selectedClass || "");

  // Đồng bộ lớp mặc định từ Context khi Context thay đổi
  useEffect(() => {
    if (selectedClass) {
      setSelectedLop(selectedClass);
    }
  }, [selectedClass]);

  const namHocKey = (config?.namHoc || "2026-2027").replace(/-/g, "_");

  // ================= DATA STATE =================
  const [selectedMon, setSelectedMon] = useState("Tin học");
  const [activityType, setActivityType] = useState("ktdk");
  const [selectedHocKy, setSelectedHocKy] = useState(
    config?.hocKy || "Giữa kỳ I"
  );
  const [selectedWeek, setSelectedWeek] = useState(Number(config?.tuan) || 1);
  const [results, setResults] = useState([]);

  // Đồng bộ giá trị mặc định khi config tải xong hoặc đổi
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

  // ================= LOADING / ACTION =================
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

  const circleIconStyle = {
    bgcolor: "white",
    boxShadow: 1,
    p: 0.5,
    width: 35,
    height: 35,
    "& svg": {
      fontSize: 20,
    },
    "&:hover": {
      bgcolor: "primary.light",
      color: "white",
    },
  };

  const loadResults = useCallback(
    async ({ showRefreshToast = false } = {}) => {
      if (!selectedLop || !selectedMon) return;
      if (isSemesterBased && !selectedHocKy) return;
      if (!isSemesterBased && !selectedWeek) return;

      setLoading(true);

      try {
        const classKey = selectedLop.replace(/\./g, "_");
        const subjectKey =
          selectedMon === "Công nghệ" ? "CongNghe" : "TinHoc";
        const hocKyCode = HOC_KY_MAP[selectedHocKy] || "";
        const currentTypeLabel =
          ACTIVITY_TYPES.find((item) => item.value === activityType)?.label ||
          activityType;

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

        // Sắp xếp tên chuẩn tiếng Việt
        const compareVietnameseName = (a, b) => {
          const namePartsA = (a.hoVaTen || "").trim().split(" ").reverse();
          const namePartsB = (b.hoVaTen || "").trim().split(" ").reverse();

          const len = Math.max(namePartsA.length, namePartsB.length);

          for (let i = 0; i < len; i++) {
            const cmp = (namePartsA[i] || "")
              .toLowerCase()
              .localeCompare((namePartsB[i] || "").toLowerCase(), "vi");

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

  const handleResetStudent = async (student) => {
    if (!student) return;

    const classKey = selectedLop.replace(/\./g, "_");
    const subjectKey = selectedMon === "Công nghệ" ? "CongNghe" : "TinHoc";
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

  const handleResetMultipleClasses = async (selectedClasses) => {
    try {
      setResults([]);
      setSnackbarSeverity("success");
      setSnackbarMessage("🧹 Đang reset dữ liệu...");
      setSnackbarOpen(true);

      const subjectKey =
        selectedMon === "Công nghệ" ? "CongNghe" : "TinHoc";
      const hocKyCode = HOC_KY_MAP?.[selectedHocKy] || "";

      if (!selectedClasses?.length) return;

      const classKeys = selectedClasses.map((lop) => lop.replace(/\./g, "_"));

      const snapshots = await Promise.all(
        classKeys.map((classKey) =>
          getDocs(collection(db, `DATA_${namHocKey}`, classKey, "HOCSINH"))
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

          updatesTasks.push({ docRef, updates });
        });
      });

      const CHUNK_SIZE = 450;
      const commitTasks = [];

      for (let i = 0; i < updatesTasks.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);

        updatesTasks.slice(i, i + CHUNK_SIZE).forEach(({ docRef, updates }) => {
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

    exportKetQuaExcel(results, selectedLop, selectedMon, scopeLabel);

    setSnackbarSeverity("success");
    setSnackbarMessage("✅ Xuất file Excel thành công!");
    setSnackbarOpen(true);
  };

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
    (isSemesterBased ? Boolean(selectedHocKy) : Boolean(selectedWeek));

  return (
    <Box
      sx={{
        minHeight: "100vh",
        //background: "linear-gradient(to bottom, #e3f2fd, #bbdefb)",
        pt: 3,
        px: 2,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <Paper
        sx={{
          p: 4,
          borderRadius: 3,
          width: "100%",
          maxWidth: 800,
          bgcolor: "white",
          position: "relative",
        }}
        elevation={6}
      >
        {/*<IconButton
          onClick={() => window.close()}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: "#64748b",
            backgroundColor: "#f1f5f9",
            "&:hover": {
              backgroundColor: "#e2e8f0",
              color: "#ef4444",
            },
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
          }}
        >
          <CloseIcon />
        </IconButton>*/}

        <Box sx={{ position: "relative", mb: 2 }}>
          {/* ICONS – luôn căn trái */}
          <Box sx={{ display: "flex", alignItems: "center", mt: -2, ml: -2 }}>
            <Stack direction="row" spacing={1}>
              <Tooltip title="Xuất Excel">
                <IconButton
                  onClick={handleExportExcel}
                  sx={{
                    ...circleIconStyle,
                    color: "primary.main",
                  }}
                >
                  <FileDownload />
                </IconButton>
              </Tooltip>

              <Tooltip title="Xóa lớp">
                <IconButton
                  onClick={() => setDeleteDialogOpen(true)}
                  sx={{
                    ...circleIconStyle,
                    color: "error.main",
                    "&:hover": {
                      bgcolor: "error.main",
                      color: "white",
                    },
                  }}
                >
                  <Delete />
                </IconButton>
              </Tooltip>

              <Tooltip title="Tải lại dữ liệu đang hiển thị">
                <span>
                  <IconButton
                    disabled={!canRefresh}
                    onClick={() => loadResults({ showRefreshToast: true })}
                    sx={{
                      ...circleIconStyle,
                      color: "info.main",
                      "&:hover": {
                        bgcolor: "info.main",
                        color: "white",
                      },
                    }}
                  >
                    <RefreshIcon
                      sx={{
                        animation: loading ? "spin 1s linear infinite" : "none",
                        "@keyframes spin": {
                          "0%": { transform: "rotate(0deg)" },
                          "100%": { transform: "rotate(360deg)" },
                        },
                      }}
                    />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Box>

          {/* TIÊU ĐỀ */}
          <Box sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
            <Typography
              variant="h5"
              fontWeight="bold"
              sx={{
                color: "#1976d2",
                mt: 1,
                textAlign: "center",
              }}
            >
              KẾT QUẢ KIỂM TRA
            </Typography>
          </Box>
        </Box>        
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "80px 130px 190px 140px",
            },
            gap: 1,
            mb: 3,
            mt: 1,
            width: "100%",
            minWidth: 0,
            boxSizing: "border-box",
            justifyContent: "center",
          }}
        >
          <TextField
            select
            label="Lớp"
            value={selectedLop}
            onChange={(e) => setSelectedLop(e.target.value)}
            size="small"
            sx={{ width: "100%", minWidth: 0 }}
          >
            {classesList.map((lop) => (
              <MenuItem key={lop} value={lop}>
                {lop}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Môn"
            value={selectedMon}
            onChange={(e) => setSelectedMon(e.target.value)}
            size="small"
            sx={{ width: "100%", minWidth: 0 }}
          >
            {["Tin học", "Công nghệ"].map((mon) => (
              <MenuItem key={mon} value={mon}>
                {mon}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Loại"
            value={activityType}
            onChange={(e) => setActivityType(e.target.value)}
            size="small"
            sx={{ width: "100%", minWidth: 0 }}
          >
            {ACTIVITY_TYPES.map((item) => (
              <MenuItem key={item.value} value={item.value}>
                {item.label}
              </MenuItem>
            ))}
          </TextField>

          {isSemesterBased ? (
            <TextField
              select
              label="Học kì"
              value={selectedHocKy}
              onChange={(e) => setSelectedHocKy(e.target.value)}
              size="small"
              sx={{ width: "100%", minWidth: 0 }}
            >
              {HOC_KY_OPTIONS.map((hk) => (
                <MenuItem key={hk.code} value={hk.label}>
                  {hk.label}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <TextField
              select
              label="Tuần"
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(Number(e.target.value))}
              size="small"
              sx={{ width: "100%", minWidth: 0 }}
            >
              {WEEK_OPTIONS.map((week) => (
                <MenuItem key={week} value={week}>
                  Tuần {week}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Box>


        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box sx={{ width: "100%", overflowX: "auto" }}>
            <TableContainer
              component={Paper}
              sx={{ boxShadow: "none", minWidth: 700 }}
            >
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell
                      sx={{
                        bgcolor: "#1976d2",
                        color: "#fff",
                        textAlign: "center",
                        width: 50,
                      }}
                    >
                      STT
                    </TableCell>
                    <TableCell
                      sx={{
                        bgcolor: "#1976d2",
                        color: "#fff",
                        textAlign: "center",
                        width: 200,
                      }}
                    >
                      Họ và tên
                    </TableCell>
                    <TableCell
                      sx={{
                        bgcolor: "#1976d2",
                        color: "#fff",
                        textAlign: "center",
                        width: 70,
                      }}
                    >
                      Điểm
                    </TableCell>
                    {activityType === "ontap" && (
                      <TableCell
                        sx={{
                          bgcolor: "#1976d2",
                          color: "#fff",
                          textAlign: "center",
                          width: 80,
                        }}
                      >
                        Số lần
                      </TableCell>
                    )}
                    <TableCell
                      sx={{
                        bgcolor: "#1976d2",
                        color: "#fff",
                        textAlign: "center",
                        width: 70,
                      }}
                    >
                      Thời gian
                    </TableCell>
                    <TableCell
                      sx={{
                        bgcolor: "#1976d2",
                        color: "#fff",
                        textAlign: "center",
                        width: 100,
                      }}
                    >
                      Ngày
                    </TableCell>
                    <TableCell
                      sx={{
                        bgcolor: "#1976d2",
                        color: "#fff",
                        textAlign: "center",
                        width: 40,
                      }}
                    >
                      Xóa
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(() => {
                    const filtered = results.filter(
                      (r) =>
                        r.diem !== "" &&
                        r.diem !== null &&
                        r.diem !== undefined
                    );

                    const displayData =
                      filtered.length > 0
                        ? filtered.map((item, idx) => ({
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

                    return displayData.map((r) => {
                      const hasData =
                        r.diem !== "" &&
                        r.diem !== null &&
                        r.diem !== undefined;

                      return (
                        <TableRow
                          key={r.docId || r.stt}
                          onMouseEnter={() => hasData && setHoverRow(r.docId)}
                          onMouseLeave={() => setHoverRow(null)}
                          sx={{
                            cursor: hasData ? "pointer" : "default",
                            transition: "background-color 0.2s",
                            backgroundColor:
                              hasData && hoverRow === r.docId
                                ? "rgba(0,0,0,0.04)"
                                : "transparent",
                          }}
                        >
                          <TableCell
                            sx={{
                              px: 1,
                              textAlign: "center",
                              border: "1px solid rgba(0,0,0,0.12)",
                            }}
                          >
                            {r.stt}
                          </TableCell>

                          <TableCell
                            sx={{
                              px: 1,
                              textAlign: "left",
                              border: "1px solid rgba(0,0,0,0.12)",
                            }}
                          >
                            {r.hoVaTen?.toUpperCase()}
                          </TableCell>

                          <TableCell
                            sx={{
                              px: 1,
                              textAlign: "center",
                              border: "1px solid rgba(0,0,0,0.12)",
                              fontWeight: "bold",
                            }}
                          >
                            {r.diem}
                          </TableCell>

                          {activityType === "ontap" && (
                            <TableCell
                              sx={{
                                px: 1,
                                textAlign: "center",
                                border: "1px solid rgba(151, 127, 127, 0.12)",
                              }}
                            >
                              {r.soLanLam}
                            </TableCell>
                          )}

                          <TableCell
                            sx={{
                              px: 1,
                              textAlign: "center",
                              border: "1px solid rgba(0,0,0,0.12)",
                            }}
                          >
                            {r.thoiGianLamBai}
                          </TableCell>

                          <TableCell
                            sx={{
                              px: 1,
                              textAlign: "center",
                              border: "1px solid rgba(0,0,0,0.12)",
                            }}
                          >
                            {r.ngayHienThi}
                          </TableCell>

                          <TableCell
                            sx={{
                              width: 40,
                              textAlign: "center",
                              border: "1px solid rgba(0,0,0,0.12)",
                            }}
                          >
                            {hasData && (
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
                                  opacity: hoverRow === r.docId ? 1 : 0,
                                  transition: "0.2s",
                                  color: "error.main",
                                }}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    });
                  })()}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        <Snackbar
          open={snackbarOpen}
          autoHideDuration={3000}
          onClose={() => setSnackbarOpen(false)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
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

        <ConfirmExportExcelDialog
          open={openExportDialog}
          title="Xuất Excel"
          content={`Bạn có muốn xuất kết quả lớp ${selectedLop} ra file Excel không?`}
          onClose={() => setOpenExportDialog(false)}
          onConfirm={handleConfirmExport}
        />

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

            if (!selectedClasses || selectedClasses.length === 0) return;

            await handleResetMultipleClasses(selectedClasses);
          }}
        />

        <DeleteStudentConfirmDialog
          open={openDeleteRow}
          student={deleteItem}
          onClose={() => {
            setOpenDeleteRow(false);
            setDeleteItem(null);
          }}
          onConfirm={handleResetStudent}
        />
      </Paper>
    </Box>
  );
}