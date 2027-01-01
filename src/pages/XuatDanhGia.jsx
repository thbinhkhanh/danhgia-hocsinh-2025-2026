
import React, { useState, useEffect } from "react";

import {
  Box,
  Button,
  Card,
  Typography,
  Stack,
  LinearProgress,
  Alert,
  Chip,
  Divider,
  Paper,
} from "@mui/material";

import {
  FolderOpenRounded,
  FileDownloadRounded,
  CheckCircleRounded,
  ErrorOutlineRounded,
  RefreshRounded,
  DescriptionRounded,
  SchoolRounded,
  CloseRounded,
  TableViewRounded
} from "@mui/icons-material";

import ExcelJS from "exceljs";

import {
  getDocs,
  collection,
} from "firebase/firestore";

import { db } from "../firebase";
import { useConfig } from "../context/ConfigContext";

export default function XuatDanhGia() {
  const { config } = useConfig();

  const namHocKey = (
    config?.namHoc || "2026-2027"
  ).replace(/-/g, "_");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [folderHandle, setFolderHandle] = useState(null);

  const [openedFiles, setOpenedFiles] = useState([]);
  const [skipped, setSkipped] = useState([]);

  const mapTerm = (text) => {
    switch (text) {
      case "Giữa kỳ I":
        return "GKI";
      case "Cuối kỳ I":
        return "CKI";
      case "Giữa kỳ II":
        return "GKII";
      case "Cuối năm":
        return "CN";
      default:
        return "GKI";
    }
  };

  const [termText, setTermText] = useState(
    config?.hocKy || "Giữa kỳ I"
  );

  const [term, setTerm] = useState(
    mapTerm(config?.hocKy || "Giữa kỳ I")
  );

  useEffect(() => {
    if (config?.hocKy && config.hocKy !== termText) {
      setTermText(config.hocKy);
      setTerm(mapTerm(config.hocKy));
    }
  }, [config?.hocKy]);

  // =====================================================
  // CHỌN THƯ MỤC
  // =====================================================

  const handleSelectFolder = async () => {
    setMessage("");

    try {
      if (!window.showDirectoryPicker) {
        setMessage(
          "Trình duyệt hiện tại không hỗ trợ chọn thư mục. Vui lòng sử dụng Chrome hoặc Edge."
        );
        setSuccess(false);
        return;
      }

      const handle = await window.showDirectoryPicker({
        mode: "readwrite",
      });

      setFolderHandle(handle);
      setOpenedFiles([]);
      setSkipped([]);
      setProgress(0);
      setSuccess(false);
    } catch (err) {
      if (err.name !== "AbortError") {
        setMessage("Không thể mở thư mục. Vui lòng thử lại.");
        setSuccess(false);
      }
    }
  };

  // =====================================================
  // XUẤT DỮ LIỆU
  // =====================================================

  const handleExportAll = async () => {
    if (!folderHandle) {
      setMessage("Vui lòng chọn thư mục dữ liệu trước khi xuất.");
      setSuccess(false);
      return;
    }

    setLoading(true);
    setSuccess(false);
    setProgress(0);
    setMessage("");
    setOpenedFiles([]);
    setSkipped([]);

    try {
      const files = [];

      for await (const entry of folderHandle.values()) {
        if (
          entry.kind === "file" &&
          entry.name.toLowerCase().endsWith(".xlsx")
        ) {
          files.push(entry);
        }
      }

      if (files.length === 0) {
        setMessage("Không tìm thấy file Excel (.xlsx) trong thư mục.");
        setSuccess(false);
        return;
      }

      const opened = [];
      const skip = [];

      let done = 0;
      let processed = 0;

      for (const fileEntry of files) {
        const className = fileEntry.name.replace(/\.xlsx$/i, "");
        const lopKey = className.replace(/\./g, "_");

        try {
          const hsSnap = await getDocs(
            collection(
              db,
              `DATA_${namHocKey}`,
              lopKey,
              "HOCSINH"
            )
          );

          if (hsSnap.empty) {
            skip.push(`Không có dữ liệu DATA lớp ${className}`);
            processed++;
            setProgress(Math.round((processed / files.length) * 100));
            continue;
          }

          const classData = {};

          hsSnap.forEach((docSnap) => {
            classData[docSnap.id] = docSnap.data();
          });

          const file = await fileEntry.getFile();
          const buffer = await file.arrayBuffer();

          const workbook = new ExcelJS.Workbook();

          try {
            await workbook.xlsx.load(buffer);
          } catch {
            skip.push(`Không thể mở file ${fileEntry.name}`);
            processed++;
            setProgress(Math.round((processed / files.length) * 100));
            continue;
          }

          const sheetNames = [
            "TH-CN (Tin học)",
            "TH-CN (Công nghệ)",
          ];

          let matchCount = 0;

          for (const sheetName of sheetNames) {
            const sheet = workbook.worksheets.find(
              (s) => s.name === sheetName
            );

            if (!sheet) continue;

            const monKey =
              sheetName === "TH-CN (Tin học)"
                ? "TinHoc"
                : "CongNghe";

            const headerRow = sheet.getRow(1).values;

            const colId = headerRow.indexOf("Mã học sinh");
            const colDgtx = headerRow.indexOf("Mức đạt được");
            const colNX = headerRow.indexOf("Nội dung nhận xét");

            if (colId === -1) {
              skip.push(
                `File ${fileEntry.name}, sheet ${sheetName}: không tìm thấy cột Mã học sinh`
              );
              continue;
            }

            sheet.eachRow((row, rowNumber) => {
              if (rowNumber < 2) return;

              const maHS = String(
                row.getCell(colId).value || ""
              )
                .trim()
                .replace(/[\u200B-\u200D\uFEFF]/g, "");

              const hs = classData[maHS];

              if (!hs || !hs[monKey]?.ktdk?.[term]) return;

              const ktdk = hs[monKey].ktdk[term];

              matchCount++;

              if (colDgtx > 0) {
                row.getCell(colDgtx).value =
                  ktdk.mucDat || "";
              }

              if (colNX > 0) {
                row.getCell(colNX).value =
                  ktdk.nhanXet || "";
              }

              // Giữa kỳ: không ghi tổng cộng
              if (term !== "GKI" && term !== "GKII") {
                row.getCell(6).value =
                  ktdk.tongCong ?? "";
              }

              // Ghi mã học kỳ vào cột I
              row.getCell(9).value =
                term === "GKI"
                  ? "GK1"
                  : term === "GKII"
                  ? "GK2"
                  : term === "CKI"
                  ? "CK1"
                  : "CK2";
            });
          }

          if (matchCount === 0) {
            skip.push(`Lớp ${className}: Không khớp học sinh`);
            processed++;
            setProgress(Math.round((processed / files.length) * 100));
            continue;
          }

          const bufferOut = await workbook.xlsx.writeBuffer();

          const writable = await fileEntry.createWritable();

          await writable.write(bufferOut);
          await writable.close();

          opened.push(className);
          done++;
        } catch (err) {
          console.error(`Lỗi xử lý lớp ${className}:`, err);
          skip.push(`Lớp ${className}: ${err.message || "Lỗi xử lý file"}`);
        }

        processed++;

        setProgress(
          Math.round((processed / files.length) * 100)
        );
      }

      setOpenedFiles(opened);
      setSkipped(skip);

      setSuccess(opened.length > 0);

      if (opened.length > 0) {
        setMessage(
          `Hoàn tất xuất dữ liệu ${termText}. Đã xử lý thành công ${done}/${files.length} file.`
        );
      } else {
        setMessage(
          "Không có file nào được xuất dữ liệu thành công."
        );
      }

      if (skip.length > 0) {
        console.warn("Các file/sheet bị bỏ qua:", skip);
      }
    } catch (err) {
      console.error("Lỗi xuất dữ liệu:", err);

      setMessage(
        "Có lỗi xảy ra trong quá trình xuất dữ liệu. Vui lòng kiểm tra lại thư mục và dữ liệu."
      );

      setSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // NHÓM LỚP THEO KHỐI
  // =====================================================

  const groupedFiles = ["4", "5"].map((grade) => ({
    grade,
    files: openedFiles
      .filter((name) => name.startsWith(grade + "."))
      .sort((a, b) => parseFloat(a) - parseFloat(b)),
  }));

  // =====================================================
  // RENDER
  // =====================================================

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
        maxWidth: 1000,
        mx: "auto",
        px: 0,
        boxSizing: "border-box",
        "& > .MuiPaper-root": {
          width: "100%",
          boxSizing: "border-box",
        },
      }}
    >
      {/* TIÊU ĐỀ */}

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
          }}
        >
          <FileDownloadRounded sx={{ fontSize: 28 }} />
        </Box>

        <Box sx={{ flex: 1 }}>
          <Typography
            sx={{
              fontSize: { xs: 18, sm: 22 },
              fontWeight: 800,
              color: "#17365d",
            }}
          >
            XUẤT DỮ LIỆU ĐÁNH GIÁ
          </Typography>

          <Typography
            sx={{
              fontSize: 13,
              color: "#64748b",
              mt: 0.3,
            }}
          >
            Cập nhật mức đạt và nội dung nhận xét vào file Excel
          </Typography>
        </Box>
      </Box>

      {/* THÔNG TIN ĐỢT ĐÁNH GIÁ */}

      <Card
        elevation={0}
        sx={{
          mb: 2.5,
          border: "1px solid #dbeafe",
          borderRadius: 3,
          bgcolor: "#fff",
        }}
      >
        <Box
          sx={{
            p: { xs: 1.2, sm: 2.2 },
            display: "flex",
            alignItems: "center",
            gap: { xs: 1, sm: 2 },
            flexWrap: "nowrap",
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              width: { xs: 34, sm: 42 },
              height: { xs: 34, sm: 42 },
              flexShrink: 0,
              borderRadius: 2,
              bgcolor: "#eff6ff",
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SchoolRounded />
          </Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 10, sm: 12 },
                color: "#64748b",
                mb: 0.4,
                whiteSpace: "nowrap",
              }}
            >
              NĂM HỌC
            </Typography>

            <Typography
              fontWeight={700}
              color="#1e293b"
              sx={{ fontSize: { xs: 12, sm: 14 }, whiteSpace: "nowrap" }}
            >
              {config?.namHoc || "2026-2027"}
            </Typography>
          </Box>

          <Divider
            orientation="vertical"
            flexItem
            sx={{ mx: { xs: 0.3, sm: 0 }, borderColor: "#dbeafe" }}
          />

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 10, sm: 12 },
                color: "#64748b",
                mb: 0.4,
                whiteSpace: "nowrap",
              }}
            >
              HỌC KỲ ĐANG CHỌN
            </Typography>

            <Chip
              label={termText}
              color="primary"
              size="small"
              sx={{
                bgcolor: "#fff",
                color: "#1565c0",
                border: "1px solid #bbdefb",
                fontWeight: 600,
                "& .MuiChip-icon": {
                  color: "#217346",
                },
              }}
            />
          </Box>
        </Box>
      </Card>

      {/* KHU VỰC CHỌN THƯ MỤC */}

      <Card
        elevation={0}
        sx={{
          mb: 2.5,
          border: "1px solid #e2e8f0",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 2 }}
          >
            <FolderOpenRounded color="primary" />

            <Typography
              sx={{
                fontWeight: 800,
                color: "#1e293b",
                fontSize: 16,
              }}
            >
              1. Chọn thư mục dữ liệu
            </Typography>
          </Stack>

          <Paper
            variant="outlined"
            sx={{
              p: 2,
              borderRadius: 2.5,
              borderStyle: folderHandle ? "solid" : "dashed",
              borderColor: folderHandle ? "#93c5fd" : "#cbd5e1",
              bgcolor: folderHandle ? "#f0f7ff" : "#f8fafc",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={2}
            >
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: 2,
                  bgcolor: "#e0edff",
                  color: "#2563eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FolderOpenRounded sx={{ fontSize: 27 }} />
              </Box>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={700} color="#334155">
                  {folderHandle
                    ? folderHandle.name
                    : "Chưa chọn thư mục"}
                </Typography>

                <Typography
                  sx={{
                    fontSize: 12,
                    color: "#64748b",
                    mt: 0.4,
                  }}
                >
                  {folderHandle
                    ? "Thư mục đã sẵn sàng để xuất dữ liệu"
                    : "Chọn thư mục chứa các file Excel của từng lớp"}
                </Typography>
              </Box>

              <Button
                variant="outlined"
                startIcon={<FolderOpenRounded />}
                onClick={handleSelectFolder}
                disabled={loading}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: 2,
                  minWidth: 145,
                }}
              >
                {folderHandle ? "Đổi thư mục" : "Chọn thư mục"}
              </Button>
            </Stack>
          </Paper>
        </Box>
      </Card>

      {/* KHU VỰC XUẤT */}

      <Card
        elevation={0}
        sx={{
          mb: 2.5,
          border: "1px solid #e2e8f0",
          borderRadius: 3,
        }}
      >
        <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 1.5 }}
          >
            <FileDownloadRounded color="primary" />

            <Typography
              sx={{
                fontWeight: 800,
                color: "#1e293b",
                fontSize: 16,
              }}
            >
              2. Xuất dữ liệu đánh giá
            </Typography>
          </Stack>

          <Typography
            sx={{
              fontSize: 13,
              color: "#64748b",
              lineHeight: 1.7,
              mb: 2,
            }}
          >
            Hệ thống sẽ đối chiếu mã học sinh trong file Excel
            với dữ liệu trên hệ thống, sau đó cập nhật mức đạt,
            nội dung nhận xét và tổng cộng theo học kỳ đang chọn.
          </Typography>

          <Alert
            severity="info"
            sx={{
              mb: 2,
              borderRadius: 2,
              fontSize: 13,
              alignItems: "center",
            }}
          >
            Dữ liệu chỉ được ghi vào các file Excel trong thư mục đã chọn. 
          </Alert>

          <Button
            fullWidth
            variant="contained"
            startIcon={
              loading ? null : <FileDownloadRounded />
            }
            onClick={handleExportAll}
            disabled={loading || !folderHandle}
            sx={{
              py: 1.35,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 800,
              fontSize: 15,
              boxShadow: "none",
              background: "linear-gradient(90deg, #1976d2, #2563eb)",
              "&:hover": {
                boxShadow: "0 5px 14px rgba(37,99,235,0.22)",
                background: "linear-gradient(90deg, #1565c0, #1d4ed8)",
              },
            }}
          >
            {loading ? "Đang xuất dữ liệu..." : "Bắt đầu xuất dữ liệu"}
          </Button>
        </Box>
      </Card>

      {/* TIẾN TRÌNH */}

      {loading && (
        <Card
          elevation={0}
          sx={{
            mb: 2,
            border: "1px solid #dbeafe",
            borderRadius: 2.5,
            width: { xs: "100%", sm: "75%", md: "60%" },
            mx: "auto",
          }}
        >
          <Box sx={{ p: { xs: 1.5, sm: 1.8 } }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 1 }}
            >
              <Typography
                fontWeight={700}
                color="#1e293b"
                fontSize={13}
              >
                Đang xử lý các file Excel
              </Typography>

              <Typography
                fontWeight={800}
                color="primary.main"
                fontSize={13}
                sx={{ fontVariantNumeric: "tabular-nums" }}
              >
                {progress}%
              </Typography>
            </Stack>

            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                height: 6,
                borderRadius: 5,
                bgcolor: "#e2e8f0",
                "& .MuiLinearProgress-bar": {
                  borderRadius: 5,
                },
              }}
            />

            <Typography
              sx={{
                mt: 0.8,
                fontSize: 11,
                color: "#64748b",
                textAlign: "center",
              }}
            >
              Vui lòng không đóng trang trong khi đang xuất dữ liệu.
            </Typography>
          </Box>
        </Card>
      )}

      {/* THÔNG BÁO */}

      {message && !loading && (
        <Alert
          severity={success ? "success" : "warning"}
          sx={{
            mb: 2.5,
            borderRadius: 2.5,
            alignItems: "center",
            fontWeight: 600,
          }}
        >
          {message}
        </Alert>
      )}

      {/* KẾT QUẢ */}

      {!loading &&
        (openedFiles.length > 0 || skipped.length > 0) && (
          <Card
            elevation={0}
            sx={{
              border: "1px solid #e2e8f0",
              borderRadius: 3,
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                p: 2.2,
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <CheckCircleRounded color="success" />

              <Typography
                sx={{
                  fontWeight: 800,
                  color: "#1e293b",
                  flex: 1,
                }}
              >
                Kết quả xử lý
              </Typography>

              <Chip
                size="small"
                color="success"
                label={`${openedFiles.length} thành công`}
              />

              {skipped.length > 0 && (
                <Chip
                  size="small"
                  color="warning"
                  label={`${skipped.length} bỏ qua`}
                />
              )}
            </Box>

            <Divider />

            <Box sx={{ p: 2.2 }}>
              {/* FILE THÀNH CÔNG */}

              {openedFiles.length > 0 && (
                <Box sx={{ mb: skipped.length > 0 ? 2.5 : 0 }}>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    sx={{ mb: 1.5 }}
                  >
                    <CheckCircleRounded
                      sx={{ color: "#16a34a", fontSize: 20 }}
                    />

                    <Typography
                      fontWeight={800}
                      color="#15803d"
                    >
                      Các lớp đã xuất thành công
                    </Typography>
                  </Stack>

                  <Stack spacing={1}>
                    {groupedFiles.map(({ grade, files }) => {
                      if (!files.length) return null;

                      return (
                        <Box
                          key={grade}
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: "#eaf4ff",
                            border: "1px solid #bbdefb",
                          }}
                        >
                          <Typography
                            fontWeight={800}
                            fontSize={13}
                            color="#1565c0"
                            sx={{ mb: 1 }}
                          >
                            KHỐI {grade}
                          </Typography>

                          <Stack
                            direction="row"
                            flexWrap="wrap"
                            gap={0.8}
                          >
                            {files.map((name) => (
                              <Chip
                                key={name}
                                icon={<TableViewRounded />}
                                label={name}
                                size="small"
                                sx={{
                                  bgcolor: "#fff",
                                  color: "#166534",
                                  border: "1px solid #bbf7d0",
                                  fontWeight: 600,
                                }}
                              />
                            ))}
                          </Stack>
                        </Box>
                      );
                    })}

                    {openedFiles.filter(
                      (name) =>
                        !["4", "5"].some(
                          (grade) => name.startsWith(grade + ".")
                        )
                    ).length > 0 && (
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                        }}
                      >
                        <Typography fontSize={13} color="#166534">
                          {openedFiles
                            .filter(
                              (name) =>
                                !["4", "5"].some(
                                  (grade) => name.startsWith(grade + ".")
                                )
                            )
                            .join(", ")}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </Box>
              )}

              {/* FILE BỊ BỎ QUA */}

              {skipped.length > 0 && (
                <Box>
                  {openedFiles.length > 0 && (
                    <Divider sx={{ mb: 2 }} />
                  )}

                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    sx={{ mb: 1.5 }}
                  >
                    <ErrorOutlineRounded
                      sx={{ color: "#d97706", fontSize: 20 }}
                    />

                    <Typography
                      fontWeight={800}
                      color="#b45309"
                    >
                      File hoặc sheet bị bỏ qua
                    </Typography>
                  </Stack>

                  <Stack spacing={0.8}>
                    {skipped.map((item, index) => (
                      <Box
                        key={`${index}-${item}`}
                        sx={{
                          p: 1.2,
                          borderRadius: 1.5,
                          bgcolor: "#fffbeb",
                          border: "1px solid #fde68a",
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: 12.5,
                            color: "#92400e",
                            lineHeight: 1.6,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {item}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}
            </Box>
          </Card>
        )}

      {/* CHÂN TRANG */}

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
  </Box>
);
}
