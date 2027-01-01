import React, { useState, useEffect, useContext } from "react";

import {
  Box,
  Typography,
  Card,
  Stack,
  IconButton,
  Button,
  Snackbar,
  Alert,
  MenuItem,
  InputLabel,
  Checkbox,
  FormControl,
  Select,
  Chip,
} from "@mui/material";

import {
  ChevronRight,
  ChevronLeft,
} from "@mui/icons-material";
import {
  DescriptionRounded,
  SchoolRounded,
} from "@mui/icons-material";

import {
  collection,
  getDoc,
  getDocs,
  deleteDoc,
  setDoc,
  doc,
} from "firebase/firestore";

import { db } from "../firebase";
import { ConfigContext } from "../context/ConfigContext";
import DeleteExamDialog from "../dialog/DeleteExamDialog";
import OverwriteConfirmDialog from "../dialog/OverwriteConfirmDialog";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

import { createOnTapExam, normalizeOnTapId, checkDuplicateOnTap } from "../utils/createOnTapExam";
import CloseIcon from "@mui/icons-material/Close";
import { useNavigate } from "react-router-dom";

export default function DeThi() {
  const navigate = useNavigate();
  // ================= IMPORT CONTEXT =================
  const { config } = useContext(ConfigContext);

  // ================= STATE: EXAM / DATA LIST =================
  const [examList, setExamList] = useState([]);
  const [onTapList, setOnTapList] = useState([]);

  // ================= STATE: SELECTION =================
  const [selectedExam, setSelectedExam] = useState([]);
  const [pendingSelectedExam, setPendingSelectedExam] = useState(null);
  const [selectedExamToDelete, setSelectedExamToDelete] = useState(null);
  const [selectedExamsToCombine, setSelectedExamsToCombine] = useState([]);
  const [selectedExamIds, setSelectedExamIds] = useState([]);

  // ================= STATE: DELETE =================
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [onTapToDelete, setOnTapToDelete] = useState(null);
  const [openOverwriteDialog, setOpenOverwriteDialog] = useState(false);
  const [pendingOnTapPayload, setPendingOnTapPayload] = useState(null);

  // ================= STATE: UI HOVER =================
  const [hoveredExamId, setHoveredExamId] = useState(null);
  const [hoveredSelectedId, setHoveredSelectedId] = useState(null);
  const [hoveredOnTapId, setHoveredOnTapId] = useState(null);

  // ================= STATE: SNACKBAR =================
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // ================= STATE: CONFIG =================
  const [selectedYear, setSelectedYear] = useState(
    config?.namHoc || "2026-2027"
  );

  // ================= UTILS =================
  const getYearKey = (namHoc) => {
    if (!namHoc) return "";
    const [start, end] = namHoc.split("-");
    return `${start.slice(-2)}-${end.slice(-2)}`;
  };

  // =========================
  // LOAD NGÂN HÀNG ĐỀ
  // =========================
  useEffect(() => {
    const fetchExams = async () => {
      try {
        const snap =
          await getDocs(
            collection(
              db,
              "NGANHANG_DE"
            )
          );
        const yearKey =
          getYearKey(selectedYear);

        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...d.data(),
          }))
          .filter((ex) =>
            ex.id.includes(yearKey)
          );
        setExamList(list);
      } catch (err) {
        console.error(
          "Lỗi lấy danh sách đề:",
          err
        );
      }
    };
    fetchExams();
  }, [selectedYear]);

  // =========================
  // LOAD DETHI
  // =========================

  useEffect(() => {

    const fetchSelected =
      async () => {
        try {
          const snap =
            await getDocs(
              collection(
                db,
                "DETHI"
              )
            );
          const list =
            snap.docs.map((d) => ({
              id: d.id,
              tenDe:
                d.data().name ||
                d.id,
            }));
          setSelectedExam(list);
        } catch (err) {

          console.error(
            "Lỗi lấy đề đã chọn:",
            err
          );
        }
      };
    fetchSelected();
  }, []);

  // =========================
  // LOAD DE_ONTAP
  // =========================

  useEffect(() => {
    const fetchOnTap = async () => {
      try {
        const snap = await getDocs(
          collection(db, "DE_ONTAP")
        );
        const yearKey = getYearKey(selectedYear);
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...d.data(),
          }))
          .filter((ex) =>
            ex.id.includes(yearKey)
          );
        setOnTapList(list);
      } catch (err) {
        console.error("Lỗi lấy đề ôn tập:", err);
      }
    };
    fetchOnTap();
  }, [selectedYear]);

  // =========================
  // LƯU DETHI
  // =========================

  const addExamToFirestore = async (ex) => {
    try {
      await setDoc(doc(db, "DETHI", ex.id), {
        name: ex.tenDe || ex.id,
      });
    } catch (err) {
      console.error("Lỗi lưu đề:", err);
    }
  };

  const removeExamFromFirestore = async (ex) => {
    try {
      await deleteDoc(doc(db, "DETHI", ex.id));
    } catch (err) {
      console.error("Lỗi xóa đề đã chọn:", err);
    }
  };

  // =========================
  // XÓA ĐỀ
  // =========================

  const handleDeleteExam = () => {
    const target =
      selectedExamToDelete ||
      pendingSelectedExam ||
      selectedExamsToCombine[0];

    if (!target?.id) {
      setSnackbar({
        open: true,
        message:
          "Vui lòng chọn một đề để xóa!",
        severity: "warning",
      });
      return;
    }
    setSelectedExamToDelete(
      target
    );
    setOpenDeleteDialog(true);
  };

  const confirmDeleteExam = async () => {
    try {
      await deleteDoc(doc(db, "NGANHANG_DE", selectedExamToDelete.id));

      setExamList(prev =>
        prev.filter(e => e.id !== selectedExamToDelete.id)
      );

      setSelectedExam(prev =>
        prev.filter(e => e.id !== selectedExamToDelete.id)
      );

      await removeExamFromFirestore(selectedExamToDelete);

      setSelectedExamToDelete(null);
      setOpenDeleteDialog(false);

      setSnackbar({
        open: true,
        message: "🗑️ Đã xóa đề!",
        severity: "success",
      });

    } catch (err) {
      console.error("Lỗi xóa đề:", err);
      setSnackbar({
        open: true,
        message: `❌ Lỗi khi xóa đề: ${err.message}`,
        severity: "error",
      });
    }
  };

  const handleCreateOnTap = async () => {
    try {
      const { docId, docData } = await createOnTapExam({
        selectedExams: selectedExamsToCombine,
        db,
        selectedYear,
        formatExamTitle,
      });

      // 👉 DÙNG HÀM RIÊNG
      const isExist = await checkDuplicateOnTap(db, docId);

      if (isExist) {
        setPendingOnTapPayload({ docId, docData });
        setOpenOverwriteDialog(true);
        return;
      }

      await setDoc(doc(db, "DE_ONTAP", docId), docData);

      setOnTapList((prev) => [
        ...prev,
        { id: docId, ...docData },
      ]);

      setSnackbar({
        open: true,
        message: "✅ Đã tạo đề ôn tập!",
        severity: "success",
      });

    } catch (err) {
      setSnackbar({
        open: true,
        message: err.message || "❌ Lỗi tạo đề ôn tập!",
        severity: "error",
      });
    }
  };

const handleOverwriteOnTap = async () => {
  try {
    if (!pendingOnTapPayload) return;

    await setDoc(
      doc(db, "DE_ONTAP", pendingOnTapPayload.docId),
      pendingOnTapPayload.docData
    );

    setOnTapList((prev) => [
      ...prev.filter((x) => x.id !== pendingOnTapPayload.docId),
      { id: pendingOnTapPayload.docId, ...pendingOnTapPayload.docData },
    ]);

    setSnackbar({
      open: true,
      message: "♻️ Đã ghi đè đề ôn tập!",
      severity: "success",
    });

    setOpenOverwriteDialog(false);
    setPendingOnTapPayload(null);

  } catch (err) {
    setSnackbar({
      open: true,
      message: "❌ Lỗi ghi đè đề ôn tập!",
      severity: "error",
    });
  }
};

const handleDeleteOnTap = (exam) => {
  setOnTapToDelete(exam);
  setOpenDeleteDialog(true);
};

const confirmDeleteOnTap = async () => {
  try {
    if (!onTapToDelete) return;

    await deleteDoc(doc(db, "DE_ONTAP", onTapToDelete.id));

    setOnTapList(prev =>
      prev.filter(e => e.id !== onTapToDelete.id)
    );

    setSnackbar({
      open: true,
      message: "🗑️ Đã xóa đề ôn tập!",
      severity: "success",
    });

    setOpenDeleteDialog(false);
    setOnTapToDelete(null);

  } catch (err) {
    console.error(err);
    setSnackbar({
      open: true,
      message: "❌ Lỗi xóa đề ôn tập!",
      severity: "error",
    });
  }
};
  
  // =========================
  // FORMAT TÊN ĐỀ
  // =========================

  const formatExamTitle = (examName = "") => {
    if (!examName) return "";

    const name = examName.startsWith("quiz_") ? examName.slice(5) : examName;
    const parts = name.split("_");

    const classPart = parts.find(p => p.toLowerCase().includes("lớp")) || "";
    const classNumber = classPart.match(/\d+/)?.[0] || "";
    const classIndex = parts.indexOf(classPart);

    let subjectPart = "", extraPart = "";

    for (let i = classIndex + 1; i < parts.length; i++) {
      const p = parts[i];

      if (!subjectPart &&
          !p.toLowerCase().includes("cki") &&
          !p.toLowerCase().includes("cn") &&
          !/\d{2}-\d{2}/.test(p)
      ) subjectPart = p;

      if (!extraPart &&
          (p.toLowerCase().includes("cki") || p.toLowerCase() === "cn")
      ) extraPart = p.toUpperCase();

      if (subjectPart && extraPart) break;
    }

    const examLetter = examName.match(/\(([^)]+)\)/)?.[1] || "";

    return `${subjectPart} ${classNumber}${extraPart ? ` - ${extraPart}` : ""} ${examLetter ? `(${examLetter})` : ""}`.trim();
  };
  
  const formatOnTapTitle = (id = "") => {
    if (!id) return "";

    let name = id.startsWith("quiz_") ? id.slice(5) : id;

    const parts = name.split("_");

    const classPart = parts.find(p => p.toLowerCase().includes("lớp")) || "";
    const classNumber = classPart.match(/\d+/)?.[0] || "";

    const subject = parts.find(
      (p) =>
        p !== classPart &&
        !p.match(/CKI|CKII|CN/i) &&
        !p.match(/\d{2}-\d{2}/)
    );

    const examType = parts.find((p) =>
      /CKI|CKII|CN/i.test(p)
    );

    const year = parts.find((p) => /\d{2}-\d{2}/.test(p));

    return `Ôn tập ${subject} ${classNumber}${
      examType ? ` - ${examType.toUpperCase()}` : ""
    } (${year})`.replace(/\s+/g, " ").trim();
  };

  const yearKey =
    getYearKey(selectedYear);

  const filteredSelectedExam =
    selectedExam.filter((ex) =>
      ex.id.includes(yearKey)
    );

  // =========================
  // SORT
  // =========================

  const sortExamList = (list) => {
    const regex = /(Công nghệ|Tin học) (\d+)(?: - (CKI|CKII|CN))? ?\(?([A-Z])?\)?/i;
    const subjectOrder = ["Công nghệ", "Tin học"];
    const extraOrder = ["CKI", "CKII", "CN"];

    return [...list].sort((a, b) => {
      const [subjectA, classA, extraA, letterA] =
        (formatExamTitle(a.tenDe || a.id).match(regex) || []).slice(1);

      const [subjectB, classB, extraB, letterB] =
        (formatExamTitle(b.tenDe || b.id).match(regex) || []).slice(1);

      if (!subjectA || !subjectB) return 0;

      const idxA = subjectOrder.indexOf(subjectA);
      const idxB = subjectOrder.indexOf(subjectB);
      if (idxA !== idxB) return idxA - idxB;

      const cA = parseInt(classA);
      const cB = parseInt(classB);
      if (cA !== cB) return cA - cB;

      const eA = extraOrder.indexOf(extraA || "") === -1 ? 99 : extraOrder.indexOf(extraA || "");
      const eB = extraOrder.indexOf(extraB || "") === -1 ? 99 : extraOrder.indexOf(extraB || "");
      if (eA !== eB) return eA - eB;

      return (letterA || "").localeCompare(letterB || "");
    });
  };

  
  return (
  <Box
    sx={{
      minHeight: "calc(100vh - 44px)",
      bgcolor: "#f3f6fb",
      p: { xs: 0, sm: 3 },
      fontFamily: '"Segoe UI", Arial, sans-serif',
      width: "100%",
      boxSizing: "border-box",
      overflowX: "hidden",
    }}
  >
    <Box
      sx={{
        width: "100%",
        maxWidth: 1600,
        mx: "auto",
        px: 0,
        boxSizing: "border-box",
        "& > .MuiPaper-root": {
          width: "100%",
          boxSizing: "border-box",
        },
      }}
    >
      {/* HEADER */}

      <Box
        sx={{
          mb: 3,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2.5,
            bgcolor: "#e3f2fd",
            color: "#1976d2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <DescriptionRounded sx={{ fontSize: 28 }} />
        </Box>

        <Box sx={{ flex: 1 }}>
          <Typography
            sx={{
              fontSize: { xs: 18, sm: 22 },
              fontWeight: 800,
              color: "#17365d",
            }}
          >
            QUẢN LÝ ĐỀ KIỂM TRA
          </Typography>

          <Typography sx={{ fontSize: 13, color: "#64748b", mt: 0.3 }}>
            Quản lý ngân hàng đề, đề thi học kỳ và đề ôn tập
          </Typography>
        </Box>
      </Box>

      {/* THÔNG TIN VÀ BỘ LỌC */}

      <Card
        elevation={0}
        sx={{
          mb: 2.5,
          border: "1px solid #dbeafe",
          borderRadius: 3,
        }}
      >
        <Box
          sx={{
            p: { xs: 1.5, sm: 2.2 },
            display: "flex",
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <Box sx={{ minWidth: 170 }}>
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 700,
                color: "#64748b",
                mb: 0.8,
              }}
            >
              NĂM HỌC
            </Typography>

            <FormControl size="small" sx={{ width: 180 }}>
              <Select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                sx={{
                  bgcolor: "#fff",
                  borderRadius: 2,
                  fontWeight: 600,
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#cbd5e1",
                  },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#1976d2",
                    borderWidth: 2,
                  },
                }}
              >
                {[
                  "2025-2026",
                  "2026-2027",
                  "2027-2028",
                  "2028-2029",
                  "2029-2030",
                ].map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Stack
            direction="row"
            spacing={1}
            flexWrap="wrap"
            useFlexGap
          >
            <Chip
              label={`${examList.length} đề ngân hàng`}
              sx={{
                bgcolor: "#e3f2fd",
                color: "#1565c0",
                fontWeight: 700,
              }}
            />

            <Chip
              label={`${filteredSelectedExam.length} đề thi`}
              sx={{
                bgcolor: "#fff7ed",
                color: "#c2410c",
                fontWeight: 700,
              }}
            />

            <Chip
              label={`${onTapList.length} đề ôn tập`}
              sx={{
                bgcolor: "#dcfce7",
                color: "#15803d",
                fontWeight: 700,
              }}
            />
          </Stack>
        </Box>
      </Card>

      {/* NỘI DUNG CHÍNH - 3 CỘT */}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
          alignItems: "start",
          width: "100%",
          minWidth: 0,
        }}
      >

        {/* ================================================= */}
        {/* CỘT 1 - NGÂN HÀNG ĐỀ */}
        {/* ================================================= */}

        <Card
          elevation={0}
          sx={{
            border: "1px solid #e2e8f0",
            borderRadius: 3,
            overflow: "hidden",
            minWidth: 0,
            width: "100%",
          }}
        >
          <Box
            sx={{
              p: 2,
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: "#eff6ff",
                color: "#2563eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <DescriptionRounded />
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={800} color="#1e293b">
                Ngân hàng đề
              </Typography>

              <Typography fontSize={12} color="#64748b">
                Chọn đề để tạo đề ôn tập hoặc chuyển sang đề thi
              </Typography>
            </Box>

            <Chip
              size="small"
              label={examList.length}
              color="primary"
              sx={{ fontWeight: 800 }}
            />
          </Box>

          <Box sx={{ p: 1.5 }}>
            <Box
              sx={{
                height: 430,
                maxHeight: "55vh",
                minHeight: 220,
                overflowY: "auto",
                borderRadius: 2,
                border: "1px solid #e2e8f0",
                bgcolor: "#f8fafc",
                p: 1.2,
                "&::-webkit-scrollbar": { width: 6 },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "#cbd5e1",
                  borderRadius: 999,
                },
              }}
            >
              {examList.length === 0 ? (
                <Box
                  sx={{
                    height: "100%",
                    minHeight: 180,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "column",
                    gap: 1,
                    color: "#94a3b8",
                  }}
                >
                  <DescriptionRounded sx={{ fontSize: 36 }} />

                  <Typography fontWeight={600} fontSize={13}>
                    Chưa có đề trong ngân hàng
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={1}>
                  {sortExamList(examList).map((ex) => {
                    const checked = selectedExamIds.includes(ex.id);

                    return (
                      <Box
                        key={ex.id}
                        onMouseEnter={() => setHoveredExamId(ex.id)}
                        onMouseLeave={() => setHoveredExamId(null)}
                        onClick={() => {
                          setSelectedExamIds((prev) =>
                            prev.includes(ex.id)
                              ? prev.filter((id) => id !== ex.id)
                              : [...prev, ex.id]
                          );

                          setSelectedExamsToCombine((prev) => {
                            const has = prev.some((e) => e.id === ex.id);

                            return has
                              ? prev.filter((e) => e.id !== ex.id)
                              : [...prev, ex];
                          });
                        }}
                        sx={{
                          p: 1.2,
                          borderRadius: 2,
                          cursor: "pointer",
                          transition: "all .18s",
                          border: checked
                            ? "1.5px solid #1976d2"
                            : "1px solid #e2e8f0",
                          bgcolor: checked ? "#eff6ff" : "#fff",
                          "&:hover": {
                            borderColor: "#90caf9",
                            bgcolor: checked ? "#eff6ff" : "#f8fbff",
                          },
                        }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={1}
                        >
                          <Checkbox
                            size="small"
                            checked={checked}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const willCheck = e.target.checked;

                              setSelectedExamIds((prev) =>
                                willCheck
                                  ? [...prev, ex.id]
                                  : prev.filter((id) => id !== ex.id)
                              );

                              setSelectedExamsToCombine((prev) => {
                                const has = prev.some(
                                  (item) => item.id === ex.id
                                );

                                if (willCheck) {
                                  return has ? prev : [...prev, ex];
                                }

                                return prev.filter(
                                  (item) => item.id !== ex.id
                                );
                              });
                            }}
                            sx={{ p: 0.5 }}
                          />

                          <Typography
                            sx={{
                              flex: 1,
                              minWidth: 0,
                              fontSize: 14,
                              fontWeight: checked ? 700 : 500,
                              color: "#1e293b",
                              lineHeight: 1.5,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {formatExamTitle(ex.tenDe || ex.id)}
                          </Typography>

                          <Stack
                            direction="row"
                            spacing={0.5}
                            alignItems="center"
                            sx={{
                              flexShrink: 0,
                              opacity: {
                                xs: 1,
                                sm: hoveredExamId === ex.id ? 1 : 0.5,
                              },
                              transition: ".18s",
                            }}
                          >
                            <IconButton
                              size="small"
                              color="error"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedExamToDelete(ex);
                                setOpenDeleteDialog(true);
                              }}
                              sx={{
                                bgcolor: "#fef2f2",
                                "&:hover": { bgcolor: "#fee2e2" },
                              }}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>

                            <IconButton
                              size="small"
                              color="primary"
                              onClick={async (e) => {
                                e.stopPropagation();

                                setSelectedExam((prev) =>
                                  prev.some((i) => i.id === ex.id)
                                    ? prev
                                    : [...prev, ex]
                                );

                                await addExamToFirestore(ex);
                              }}
                              sx={{
                                bgcolor: "#eff6ff",
                                "&:hover": { bgcolor: "#dbeafe" },
                              }}
                            >
                              <ChevronRight />
                            </IconButton>
                          </Stack>
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </Box>

            {/* TẠO ĐỀ ÔN TẬP */}

            <Button
              fullWidth
              variant="contained"
              color="success"
              onClick={handleCreateOnTap}
              disabled={selectedExamsToCombine.length === 0}
              sx={{
                mt: 1.5,
                py: 1.2,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 800,
                boxShadow: "none",
                "&:hover": { boxShadow: "none" },
              }}
            >
              Tạo đề ôn tập
              {selectedExamsToCombine.length > 0
                ? ` (${selectedExamsToCombine.length} đề đã chọn)`
                : ""}
            </Button>
          </Box>
        </Card>

        {/* ================================================= */}
        {/* CỘT 2 - ĐỀ THI HỌC KỲ */}
        {/* ================================================= */}

        <Card
          elevation={0}
          sx={{
            border: "1px solid #e2e8f0",
            borderRadius: 3,
            overflow: "hidden",
            minWidth: 0,
            width: "100%",
          }}
        >
          <Box
            sx={{
              p: 2,
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: "#fff7ed",
                color: "#ea580c",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <SchoolRounded />
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={800} color="#1e293b">
                Đề thi học kỳ
              </Typography>

              <Typography fontSize={12} color="#64748b">
                Danh sách đề đã được lựa chọn
              </Typography>
            </Box>

            <Chip
              size="small"
              label={filteredSelectedExam.length}
              sx={{
                bgcolor: "#fff7ed",
                color: "#c2410c",
                fontWeight: 800,
              }}
            />
          </Box>

          <Box sx={{ p: 1.5 }}>
            <Box
              sx={{
                height: 430,
                maxHeight: "55vh",
                minHeight: 220,
                overflowY: "auto",
                borderRadius: 2,
                border: "1px solid #e2e8f0",
                bgcolor: "#f8fafc",
                p: 1.2,
                "&::-webkit-scrollbar": { width: 6 },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "#cbd5e1",
                  borderRadius: 999,
                },
              }}
            >
              {filteredSelectedExam.length === 0 ? (
                <Box
                  sx={{
                    minHeight: 180,
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#94a3b8",
                    flexDirection: "column",
                    gap: 0.5,
                  }}
                >
                  <SchoolRounded sx={{ fontSize: 28 }} />

                  <Typography fontSize={13} fontWeight={600}>
                    Chưa có đề thi
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={1}>
                  {filteredSelectedExam.map((ex) => (
                    <Box
                      key={ex.id}
                      onMouseEnter={() => {
                        setPendingSelectedExam(ex);
                        setHoveredSelectedId(ex.id);
                      }}
                      onMouseLeave={() => {
                        setPendingSelectedExam(null);
                        setHoveredSelectedId(null);
                      }}
                      sx={{
                        p: 1.2,
                        borderRadius: 2,
                        border:
                          pendingSelectedExam?.id === ex.id
                            ? "1.5px solid #1976d2"
                            : "1px solid #e2e8f0",
                        bgcolor:
                          pendingSelectedExam?.id === ex.id
                            ? "#eff6ff"
                            : "#fff",
                        transition: ".18s",
                        "&:hover": {
                          borderColor: "#90caf9",
                          bgcolor: "#f8fbff",
                        },
                      }}
                    >
                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                      >
                        <Box
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: 1.5,
                            bgcolor: "#eff6ff",
                            color: "#2563eb",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <DescriptionRounded fontSize="small" />
                        </Box>

                        <Typography
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            fontSize: 14,
                            fontWeight: 600,
                            color: "#1e293b",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {formatExamTitle(ex.tenDe || ex.id)}
                        </Typography>

                        <IconButton
                          size="small"
                          color="error"
                          onClick={async () => {
                            setSelectedExam((prev) =>
                              prev.filter((e) => e.id !== ex.id)
                            );

                            await removeExamFromFirestore(ex);
                          }}
                          sx={{
                            flexShrink: 0,
                            bgcolor: "#fef2f2",
                            "&:hover": { bgcolor: "#fee2e2" },
                          }}
                        >
                          <ChevronLeft />
                        </IconButton>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Box>
        </Card>

        {/* ================================================= */}
        {/* CỘT 3 - ĐỀ ÔN TẬP */}
        {/* ================================================= */}

        <Card
          elevation={0}
          sx={{
            border: "1px solid #e2e8f0",
            borderRadius: 3,
            overflow: "hidden",
            minWidth: 0,
            width: "100%",
          }}
        >
          <Box
            sx={{
              p: 2,
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: "#f0fdf4",
                color: "#16a34a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <DescriptionRounded />
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography fontWeight={800} color="#1e293b">
                Đề ôn tập
              </Typography>

              <Typography fontSize={12} color="#64748b">
                Các đề ôn tập đã được tạo
              </Typography>
            </Box>

            <Chip
              size="small"
              label={onTapList.length}
              sx={{
                bgcolor: "#dcfce7",
                color: "#15803d",
                fontWeight: 800,
              }}
            />
          </Box>

          <Box sx={{ p: 1.5 }}>
            <Box
              sx={{
                height: 430,
                maxHeight: "55vh",
                minHeight: 220,
                overflowY: "auto",
                borderRadius: 2,
                border: "1px solid #e2e8f0",
                bgcolor: "#f8fafc",
                p: 1.2,
                "&::-webkit-scrollbar": { width: 6 },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "#cbd5e1",
                  borderRadius: 999,
                },
              }}
            >
              {onTapList.length === 0 ? (
                <Box
                  sx={{
                    minHeight: 180,
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#94a3b8",
                    flexDirection: "column",
                    gap: 0.5,
                  }}
                >
                  <DescriptionRounded sx={{ fontSize: 28 }} />

                  <Typography fontSize={13} fontWeight={600}>
                    Chưa có đề ôn tập
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={1}>
                  {onTapList.map((ex) => (
                    <Box
                      key={ex.id}
                      onMouseEnter={() => setHoveredOnTapId(ex.id)}
                      onMouseLeave={() => setHoveredOnTapId(null)}
                      sx={{
                        p: 1.2,
                        borderRadius: 2,
                        border: "1px solid #e2e8f0",
                        bgcolor: "#fff",
                        transition: ".18s",
                        "&:hover": {
                          borderColor: "#86efac",
                          bgcolor: "#f0fdf4",
                        },
                      }}
                    >
                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                      >
                        <Box
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: 1.5,
                            bgcolor: "#f0fdf4",
                            color: "#16a34a",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <DescriptionRounded fontSize="small" />
                        </Box>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontSize: 14,
                              fontWeight: 600,
                              color: "#1e293b",
                              overflowWrap: "anywhere",
                            }}
                          >
                            {formatOnTapTitle(ex.id)}
                          </Typography>

                          <Typography
                            sx={{
                              fontSize: 12,
                              color: "#64748b",
                              mt: 0.3,
                            }}
                          >
                            {ex.questions?.length || 0} câu hỏi
                          </Typography>
                        </Box>

                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteOnTap(ex)}
                          sx={{
                            flexShrink: 0,
                            bgcolor: "#fef2f2",
                            "&:hover": { bgcolor: "#fee2e2" },
                          }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Box>
        </Card>
      </Box>

      {/* FOOTER */}

      <Typography
        sx={{
          textAlign: "center",
          mt: 3,
          fontSize: 11.5,
          color: "#94a3b8",
        }}
      >
        HỆ THỐNG THÔNG TIN QUẢN LÝ GIÁO DỤC
      </Typography>
    </Box>

    {/* SNACKBAR */}

    <Snackbar
      open={snackbar.open}
      autoHideDuration={3000}
      onClose={() =>
        setSnackbar((s) => ({ ...s, open: false }))
      }
      anchorOrigin={{
        vertical: "bottom",
        horizontal: "right",
      }}
    >
      <Alert
        severity={snackbar.severity}
        variant="filled"
        onClose={() =>
          setSnackbar((s) => ({ ...s, open: false }))
        }
        sx={{
          borderRadius: 2,
          fontWeight: 600,
        }}
      >
        {snackbar.message}
      </Alert>
    </Snackbar>

    {/* DELETE DIALOG */}

    <DeleteExamDialog
      open={openDeleteDialog}
      onClose={() => {
        setOpenDeleteDialog(false);
        setSelectedExamToDelete(null);
        setOnTapToDelete(null);
      }}
      onConfirm={() => {
        if (onTapToDelete) {
          confirmDeleteOnTap();
        } else {
          confirmDeleteExam();
        }
      }}
    />

    {/* OVERWRITE DIALOG */}

    <OverwriteConfirmDialog
      open={openOverwriteDialog}
      onClose={() => {
        setOpenOverwriteDialog(false);
        setPendingOnTapPayload(null);
      }}
      onConfirm={handleOverwriteOnTap}
    />
  </Box>
);

}