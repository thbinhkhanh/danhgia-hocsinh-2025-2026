import React, { useState, useEffect } from "react";

import {
  Box,
  Typography,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  LinearProgress,
  FormControlLabel,
  Switch,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";

import { useNavigate } from "react-router-dom";

import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase";

import { ConfigContext } from "../context/ConfigContext";

import { uploadPPCT } from "../utils/uploadPPCT";

export default function PPCT() {
  const navigate = useNavigate();

  const { config, setConfig } =
    React.useContext(ConfigContext);

  // =========================================================
  // STATE
  // =========================================================

  const [ppct, setPpct] = useState([]);

  // MÔN
  // Tin học dùng dữ liệu Firestore hiện tại.
  // Công nghệ dùng document riêng.
  const [selectedMon, setSelectedMon] =
    useState("Tin học");

  const [selectedKhoi, setSelectedKhoi] =
    useState("khoi4");

  const [showChuDe, setShowChuDe] =
    useState(false);

  const [ppctReloadKey, setPpctReloadKey] =
    useState(0);

  const [uploadProgress, setUploadProgress] =
    useState(0);

  const [uploading, setUploading] =
    useState(false);

  const [selectedNamHoc, setSelectedNamHoc] =
    useState(config?.namHoc || "");

  const fileInputRef = React.useRef(null);

  // =========================================================
  // NĂM HỌC KEY
  // =========================================================

  const namHocKey = (
    config?.namHoc || "2026-2027"
  ).replace(/-/g, "_");

  // =========================================================
  // XÁC ĐỊNH DOCUMENT PPCT
  // =========================================================
  //
  // TIN HỌC:
  // Giữ nguyên dữ liệu hiện tại:
  //
  // PPCT/khoi4_2025-2026
  // PPCT/khoi4_2026-2027
  // PPCT/khoi5_2025-2026
  // PPCT/khoi5_2026-2027
  //
  // CÔNG NGHỆ:
  //
  // PPCT/CongNghe_khoi4_2025-2026
  // PPCT/CongNghe_khoi4_2026-2027
  // PPCT/CongNghe_khoi5_2025-2026
  // PPCT/CongNghe_khoi5_2026-2027
  //
  // =========================================================

  const getPPCTDocId = () => {
    if (selectedMon === "Tin học") {
      return `${selectedKhoi}_${config?.namHoc}`;
    }

    return `CongNghe_${selectedKhoi}_${config?.namHoc}`;
  };

  // =========================================================
  // LẤY CONFIG REALTIME
  // Nguồn sự thật duy nhất
  // =========================================================

  useEffect(() => {
    const docRef = doc(
      db,
      "CONFIG",
      "config"
    );

    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (!docSnap.exists()) return;

        const data = docSnap.data();

        const namHoc =
          data.namHoc || "2026-2027";

        const lop =
          data.lop || "";

        // Merge config
        // Không overwrite các trường khác
        setConfig((prev) => ({
          ...prev,
          namHoc,
          lop,
        }));

        // Đồng bộ năm học cho UI
        setSelectedNamHoc(namHoc);
      }
    );

    return () => unsubscribe();
  }, [setConfig]);

  // =========================================================
  // LẤY PPCT TỪ FIRESTORE
  // =========================================================

  useEffect(() => {
    if (
      !selectedMon ||
      !selectedKhoi ||
      !config?.namHoc
    ) {
      return;
    }

    const fetchPPCT = async () => {
      try {
        // =====================================================
        // XÁC ĐỊNH DOCUMENT THEO MÔN
        // =====================================================

        const ppctDocId =
          selectedMon === "Tin học"
            ? `${selectedKhoi}_${config.namHoc}`
            : `CongNghe_${selectedKhoi}_${config.namHoc}`;

        const docRef = doc(
          db,
          "PPCT",
          ppctDocId
        );

        const snap =
          await getDoc(docRef);

        if (!snap.exists()) {
          setPpct([]);
          return;
        }

        const data = snap.data();

        // =====================================================
        // CHUYỂN DỮ LIỆU FIRESTORE THÀNH MẢNG
        // =====================================================

        const list = Object.entries(data)
          .map(([key, value]) => {
            const weekRaw = key.replace("tuan_", "");

            const weekParts = weekRaw
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean);

            let weekText = weekRaw;

            if (weekParts.length === 1) {
              // 17 → 17
              weekText = weekParts[0];
            } else if (weekParts.length === 2) {
              const start = Number(weekParts[0]);
              const end = Number(weekParts[1]);

              // Nếu là đúng 2 tuần liên tiếp → +
              // Ví dụ: 1,2 → 1 + 2
              //        7,8 → 7 + 8
              if (end - start === 1) {
                weekText = `${weekParts[0]} + ${weekParts[1]}`;
              } else {
                // Khoảng từ 2 số nhưng không liên tiếp → -
                weekText = `${weekParts[0]} - ${weekParts[1]}`;
              }
            } else {
              // Có từ 3 tuần trở lên → -
              // Ví dụ: 6,7,8 → 6 - 8
              //        9,10,11,12 → 9 - 12
              weekText = `${weekParts[0]} - ${
                weekParts[weekParts.length - 1]
              }`;
            }

            const firstWeek = parseInt(
              weekParts[0],
              10
            );

            return {
              tuan: weekText,

              chuDe:
                value?.chuDe || "",

              tenBaiHoc:
                value?.tenBaiHoc || "",

              lt:
                value?.lt || "",

              th:
                value?.th || "",

              _sortWeek: firstWeek,
            };
          })

          .sort(
            (a, b) =>
              a._sortWeek -
              b._sortWeek
          )

          .map(
            ({
              _sortWeek,
              ...rest
            }) => rest
          );

        // =====================================================
        // MERGE CHỦ ĐỀ - ROWSPAN
        // =====================================================

        const processed = [];

        let i = 0;

        while (i < list.length) {
          const currentChuDe =
            list[i].chuDe;

          let rowSpan = 1;

          for (
            let j = i + 1;
            j < list.length;
            j++
          ) {
            if (
              list[j].chuDe ===
              currentChuDe
            ) {
              rowSpan++;
            } else {
              break;
            }
          }

          processed.push({
            ...list[i],

            _showChuDe: true,

            _rowSpan: rowSpan,
          });

          for (
            let k = 1;
            k < rowSpan;
            k++
          ) {
            processed.push({
              ...list[i + k],

              _showChuDe: false,

              _rowSpan: 0,
            });
          }

          i += rowSpan;
        }

        setPpct(processed);
      } catch (err) {
        console.error(
          "❌ Lỗi lấy PPCT:",
          err
        );

        setPpct([]);
      }
    };

    fetchPPCT();
  }, [
    selectedMon,
    selectedKhoi,
    config?.namHoc,
    ppctReloadKey,
  ]);

  // =========================================================
  // TỔNG LÝ THUYẾT
  // =========================================================

  const tongLT = ppct.reduce(
    (sum, row) =>
      sum + (Number(row.lt) || 0),
    0
  );

  // =========================================================
  // TỔNG THỰC HÀNH
  // Bỏ các tiết Ôn tập + Kiểm tra
  // =========================================================

  const tongTH = ppct.reduce(
    (sum, row) => {
      const ten =
        row.tenBaiHoc
          ?.toLowerCase() || "";

      if (
        ten.includes("ôn tập") ||
        ten.includes("kiểm tra")
      ) {
        return sum;
      }

      return (
        sum +
        (Number(row.th) || 0)
      );
    },
    0
  );

  // =========================================================
  // MỞ CHỌN FILE EXCEL
  // =========================================================

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  // =========================================================
  // UPLOAD PPCT
  // =========================================================

  const handleFileChange = async (e) => {
    const files = Array.from(
      e.target.files || []
    );

    if (!files.length) return;

    setUploading(true);

    setUploadProgress(0);

    try {
      for (
        let i = 0;
        i < files.length;
        i++
      ) {
        const file = files[i];

        await uploadPPCT({
          file,

          db,

          namHoc: config?.namHoc,

          // MÔN
          mon: selectedMon,

          // KHỐI
          khoi: selectedKhoi,

          onProgress: (p) => {
            const global =
              Math.round(
                ((i + p / 100) /
                  files.length) *
                  100
              );

            setUploadProgress(
              global
            );
          },
        });
      }

      // =====================================================
      // RELOAD PPCT
      // =====================================================

      setPpctReloadKey(
        (key) => key + 1
      );

      setUploadProgress(100);
    } catch (err) {
      console.error(
        "❌ Lỗi upload PPCT:",
        err
      );
    } finally {
      setTimeout(() => {
        setUploading(false);

        setUploadProgress(0);
      }, 500);

      // Cho phép chọn lại cùng một file
      e.target.value = null;
    }
  };

  // =========================================================
  // ĐỔI NĂM HỌC
  // =========================================================

  const handleNamHocChange = async (e) => {
    const newNamHoc =
      e.target.value;

    try {
      await setDoc(
        doc(
          db,
          "CONFIG",
          "config"
        ),
        {
          namHoc: newNamHoc,
        },
        {
          merge: true,
        }
      );
    } catch (err) {
      console.error(
        "❌ Lỗi cập nhật năm học:",
        err
      );
    }
  };

  // =========================================================
  // RENDER
  // =========================================================




return (
  <Box
    sx={{
      minHeight: "calc(100vh - 44px)",
      bgcolor: "#f3f6fb",
      p: { xs: 0, sm: 3 },
      fontFamily: '"Segoe UI", Arial, sans-serif',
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
          <MenuBookRoundedIcon
            sx={{
              fontSize: 32,
              color: "#1976d2",
            }}
          />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: { xs: 18, sm: 22 },
              fontWeight: 800,
              color: "#17365d",
            }}
          >
            PHÂN PHỐI CHƯƠNG TRÌNH
          </Typography>

          <Typography
            sx={{
              fontSize: 13,
              color: "#64748b",
              mt: 0.3,
            }}
          >
            Quản lý nội dung giảng dạy, số tiết lý thuyết và thực hành
          </Typography>
        </Box>

        <Tooltip title={`Tải PPCT môn ${selectedMon} từ Excel`}>
          <span>
            <IconButton
              onClick={handleUploadClick}
              disabled={uploading}
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2,
                bgcolor: "#e3f2fd",
                color: "#1976d2",
                "&:hover": {
                  bgcolor: "#bbdefb",
                },
                "&.Mui-disabled": {
                  bgcolor: "#f1f5f9",
                },
              }}
            >
              <FileUploadIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      {/* THÔNG TIN VÀ BỘ LỌC */}

      <Paper
        elevation={0}
        sx={{
          mb: 2.5,
          border: "1px solid #dbeafe",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: { xs: 1.5, sm: 2.5 },
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start",
            gap: 1.5,
            flexWrap: "wrap",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "flex-end",
              gap: { xs: 1, sm: 1.5 },
              flexWrap: "wrap",
              width: "100%",
            }}
          >
            {/* MÔN HỌC */}

            <Box>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: "#64748b",
                  mb: 0.7,
                }}
              >
                MÔN HỌC
              </Typography>

              <FormControl
                size="small"
                sx={{
                  width: { xs: 135, sm: 160 },
                }}
              >
                <Select
                  value={selectedMon}
                  onChange={(e) => setSelectedMon(e.target.value)}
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
                  <MenuItem value="Tin học">Tin học</MenuItem>
                  <MenuItem value="Công nghệ">Công nghệ</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {/* KHỐI LỚP */}

            <Box>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: "#64748b",
                  mb: 0.7,
                }}
              >
                KHỐI LỚP
              </Typography>

              <FormControl
                size="small"
                sx={{ width: { xs: 90, sm: 100 } }}
              >
                <Select
                  value={selectedKhoi}
                  onChange={(e) => setSelectedKhoi(e.target.value)}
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
                  <MenuItem value="khoi4">Lớp 4</MenuItem>
                  <MenuItem value="khoi5">Lớp 5</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {/* NĂM HỌC - ĐANG ẨN */}

            {/*
            <Box>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: "#64748b",
                  mb: 0.7,
                }}
              >
                NĂM HỌC
              </Typography>

              <Box
                sx={{
                  height: 40,
                  minWidth: 125,
                  px: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: 2,
                  color: "#1d4ed8",
                  fontSize: 14,
                  fontWeight: 800,
                }}
              >
                {config?.namHoc || "2026-2027"}
              </Box>
            </Box>
            */}

            {/* HIỂN THỊ CHỦ ĐỀ */}

            <Box
              sx={{
                height: 40,
                width: { xs: 44, sm: "auto" },
                minWidth: { xs: 44, sm: "auto" },
                px: { xs: 0, sm: 1.5 },
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxSizing: "border-box",
                borderRadius: 2,
                bgcolor: showChuDe ? "#eff6ff" : "#f8fafc",
                border: "1px solid",
                borderColor: showChuDe ? "#bfdbfe" : "#e2e8f0",
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.5,
                }}
              >
                <Switch
                  checked={showChuDe}
                  onChange={(e) =>
                    setShowChuDe(e.target.checked)
                  }
                  color="primary"
                  size="small"
                  sx={{
                    m: 0,
                    p: 0.5,
                  }}
                />

                {/* Chỉ hiện chữ trên máy tính */}

                <Typography
                  sx={{
                    display: { xs: "none", sm: "block" },
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#334155",
                    whiteSpace: "nowrap",
                  }}
                >
                  Hiện cChủ đề
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* THỐNG KÊ SỐ TIẾT */}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: { xs: 0.7, sm: 1.5 },
          mb: 2,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1, sm: 1.5 },
            border: "1px solid #dbeafe",
            borderRadius: 2,
            bgcolor: "#fff",
          }}
        >
          <Typography
            sx={{
              fontSize: { xs: 9, sm: 11 },
              fontWeight: 700,
              color: "#64748b",
            }}
          >
            SỐ NỘI DUNG
          </Typography>

          <Typography
            sx={{
              fontSize: { xs: 19, sm: 23 },
              fontWeight: 800,
              color: "#1976d2",
              mt: 0.3,
            }}
          >
            {ppct.length}
          </Typography>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1, sm: 1.5 },
            border: "1px solid #bfdbfe",
            borderRadius: 2,
            bgcolor: "#eff6ff",
          }}
        >
          <Typography
            sx={{
              fontSize: { xs: 9, sm: 11 },
              fontWeight: 700,
              color: "#64748b",
            }}
          >
            TỔNG LÝ THUYẾT
          </Typography>

          <Typography
            sx={{
              fontSize: { xs: 19, sm: 23 },
              fontWeight: 800,
              color: "#2563eb",
              mt: 0.3,
            }}
          >
            {tongLT}
          </Typography>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1, sm: 1.5 },
            border: "1px solid #bbf7d0",
            borderRadius: 2,
            bgcolor: "#f0fdf4",
          }}
        >
          <Typography
            sx={{
              fontSize: { xs: 9, sm: 11 },
              fontWeight: 700,
              color: "#64748b",
            }}
          >
            TỔNG THỰC HÀNH
          </Typography>

          <Typography
            sx={{
              fontSize: { xs: 19, sm: 23 },
              fontWeight: 800,
              color: "#16a34a",
              mt: 0.3,
            }}
          >
            {tongTH}
          </Typography>
        </Paper>
      </Box>

      {/* TIẾN TRÌNH UPLOAD */}

      {uploading && (
        <Paper
          elevation={0}
          sx={{
            mb: 2.5,
            p: 2,
            border: "1px solid #bfdbfe",
            borderRadius: 3,
            bgcolor: "#fff",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 1,
            }}
          >
            <Typography
              fontSize={13}
              fontWeight={700}
              color="#1e40af"
            >
              Đang tải dữ liệu PPCT...
            </Typography>

            <Typography
              fontSize={13}
              fontWeight={800}
              color="#1976d2"
            >
              {uploadProgress}%
            </Typography>
          </Box>

          <LinearProgress
            variant="determinate"
            value={uploadProgress}
            sx={{
              height: 7,
              borderRadius: 10,
              bgcolor: "#dbeafe",
              "& .MuiLinearProgress-bar": {
                borderRadius: 10,
                bgcolor: "#1976d2",
              },
            }}
          />
        </Paper>
      )}

      {/* BẢNG PPCT */}

      <Paper
        elevation={0}
        sx={{
          border: "1px solid #e2e8f0",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        {/* TIÊU ĐỀ BẢNG */}

        <Box
          sx={{
            p: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            flexWrap: "wrap",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: 16,
                fontWeight: 800,
                color: "#1e293b",
              }}
            >
              Nội dung phân phối chương trình
            </Typography>

            <Typography
              sx={{
                fontSize: 12,
                color: "#64748b",
                mt: 0.3,
              }}
            >
              {selectedMon} · Lớp {selectedKhoi === "khoi4" ? "4" : "5"} · {config?.namHoc || "2026-2027"}
            </Typography>
          </Box>

          <Box
            sx={{
              px: 1.5,
              py: 0.7,
              borderRadius: 2,
              bgcolor: "#eff6ff",
              color: "#1d4ed8",
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {ppct.length} nội dung
          </Box>
        </Box>

        <TableContainer
          sx={{
            overflowX: "auto",
            maxHeight: {
              xs: "none",
              sm: "calc(100vh - 340px)",
            },
            overflowY: {
              xs: "visible",
              sm: "auto",
            },
            "&::-webkit-scrollbar": {
              width: 7,
              height: 7,
            },
            "&::-webkit-scrollbar-thumb": {
              bgcolor: "#cbd5e1",
              borderRadius: 999,
            },
          }}
        >
          <Table
            size="small"
            stickyHeader={false}
            sx={{
              tableLayout: "fixed",
              minWidth: showChuDe ? 1020 : 700,
              borderCollapse: "separate",
              borderSpacing: 0,
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell
                  align="center"
                  sx={{
                    width: 80,
                    bgcolor: "#1976d2",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 12,
                    borderRight: "1px solid #ffffff30",
                    borderBottom: "none",
                    py: 1.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  TUẦN
                </TableCell>

                {showChuDe && (
                  <TableCell
                    align="center"
                    sx={{
                      width: 320,
                      bgcolor: "#1976d2",
                      color: "#fff",
                      fontWeight: 800,
                      fontSize: 12,
                      borderRight: "1px solid #ffffff30",
                      borderBottom: "none",
                      py: 1.5,
                      whiteSpace: "nowrap",
                    }}
                  >
                    CHỦ ĐỀ
                  </TableCell>
                )}

                <TableCell
                  align="center"
                  sx={{
                    width: 320,
                    bgcolor: "#1976d2",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 12,
                    borderRight: "1px solid #ffffff30",
                    borderBottom: "none",
                    py: 1.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  TÊN BÀI HỌC
                </TableCell>

                <TableCell
                  align="center"
                  sx={{
                    width: 90,
                    bgcolor: "#1976d2",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 12,
                    borderRight: "1px solid #ffffff30",
                    borderBottom: "none",
                    py: 1.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  LÝ THUYẾT
                </TableCell>

                <TableCell
                  align="center"
                  sx={{
                    width: 90,
                    bgcolor: "#1976d2",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 12,
                    borderBottom: "none",
                    py: 1.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  THỰC HÀNH
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {ppct.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={showChuDe ? 5 : 4}
                    align="center"
                    sx={{
                      py: 7,
                      borderBottom: "none",
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 1,
                        color: "#94a3b8",
                      }}
                    >
                      <FileUploadIcon sx={{ fontSize: 36 }} />

                      <Typography
                        fontSize={14}
                        fontWeight={700}
                      >
                        Chưa có dữ liệu phân phối chương trình
                      </Typography>

                      <Typography fontSize={12}>
                        Hãy chọn môn, lớp hoặc tải lên file Excel PPCT.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                ppct.map((row, idx) => {
                  const isOnTap =
                    row.tenBaiHoc
                      ?.toLowerCase()
                      .includes("ôn tập");

                  const isKiemTra =
                    row.tenBaiHoc
                      ?.toLowerCase()
                      .includes("kiểm tra");

                  const bgColor = isOnTap
                    ? "#fffbeb"
                    : isKiemTra
                    ? "#eff6ff"
                    : idx % 2 === 0
                    ? "#ffffff"
                    : "#f8fafc";

                  return (
                    <TableRow
                      key={idx}
                      sx={{
                        bgcolor: bgColor,
                        "&:hover": {
                          bgcolor: "#f1f5f9",
                        },
                      }}
                    >
                      <TableCell
                        align="center"
                        sx={{
                          borderRight: "1px solid #e2e8f0",
                          borderBottom: "1px solid #e2e8f0",
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#334155",
                          whiteSpace: "nowrap",
                          py: 1.2,
                        }}
                      >
                        {row.tuan}
                      </TableCell>

                      {showChuDe && row._showChuDe && (
                        <TableCell
                          rowSpan={row._rowSpan}
                          sx={{
                            width: 320,
                            maxWidth: 320,
                            borderRight: "1px solid #e2e8f0",
                            borderBottom: "1px solid #e2e8f0",
                            verticalAlign: "middle",
                            fontSize: 13,
                            fontWeight: 700,
                            color: "#1e40af",
                            bgcolor: "#eff6ff",
                            textTransform: "uppercase",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                          title={row.chuDe}
                        >
                          {row.chuDe}
                        </TableCell>
                      )}

                      <TableCell
                        sx={{
                          width: 320,
                          maxWidth: 320,
                          borderRight: "1px solid #e2e8f0",
                          borderBottom: "1px solid #e2e8f0",
                          fontSize: 13,
                          color: "#334155",
                          fontWeight: isKiemTra ? 800 : 500,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          py: 1.2,
                        }}
                        title={row.tenBaiHoc}
                      >
                        {row.tenBaiHoc}
                      </TableCell>

                      <TableCell
                        align="center"
                        sx={{
                          borderRight: "1px solid #e2e8f0",
                          borderBottom: "1px solid #e2e8f0",
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#334155",
                        }}
                      >
                        {row.lt || ""}
                      </TableCell>

                      <TableCell
                        align="center"
                        sx={{
                          borderBottom: "1px solid #e2e8f0",
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#334155",
                        }}
                      >
                        {row.th || ""}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}

              {/* DÒNG TỔNG */}

              <TableRow
                sx={{
                  bgcolor: "#eff6ff",
                  "& td": {
                    borderTop: "2px solid #93c5fd",
                  },
                }}
              >
                <TableCell
                  align="center"
                  sx={{
                    borderRight: "1px solid #dbeafe",
                    borderBottom: "none",
                    fontWeight: 800,
                    color: "#1e40af",
                    py: 1.5,
                  }}
                >
                  TỔNG
                </TableCell>

                {showChuDe && (
                  <TableCell
                    sx={{
                      borderRight: "1px solid #dbeafe",
                      borderBottom: "none",
                    }}
                  />
                )}

                <TableCell
                  sx={{
                    borderRight: "1px solid #dbeafe",
                    borderBottom: "none",
                  }}
                />

                <TableCell
                  align="center"
                  sx={{
                    borderRight: "1px solid #dbeafe",
                    borderBottom: "none",
                    fontWeight: 900,
                    color: "#2563eb",
                    fontSize: 15,
                  }}
                >
                  {tongLT}
                </TableCell>

                <TableCell
                  align="center"
                  sx={{
                    borderBottom: "none",
                    fontWeight: 900,
                    color: "#16a34a",
                    fontSize: 15,
                  }}
                >
                  {tongTH}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>

        {/* CHÚ THÍCH */}

        <Box
          sx={{
            p: 1.5,
            display: "flex",
            alignItems: "center",
            gap: 2,
            flexWrap: "wrap",
            borderTop: "1px solid #e2e8f0",
            bgcolor: "#fff",
          }}
        >
          <Box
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
                bgcolor: "#fffbeb",
                border: "1px solid #fcd34d",
              }}
            />

            <Typography fontSize={11} color="#64748b">
              Ôn tập
            </Typography>
          </Box>

          <Box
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
                bgcolor: "#eff6ff",
                border: "1px solid #93c5fd",
              }}
            />

            <Typography fontSize={11} color="#64748b">
              Kiểm tra
            </Typography>
          </Box>
        </Box>
      </Paper>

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

    {/* FILE INPUT */}

    <input
      ref={fileInputRef}
      type="file"
      hidden
      accept=".xlsx"
      multiple
      onChange={handleFileChange}
    />
  </Box>
);
}