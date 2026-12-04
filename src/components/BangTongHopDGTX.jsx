
import React, { useState, useMemo } from "react";

import {
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Paper,
  Box,
  Typography,
  FormControl,
  Select,
  MenuItem,
  Tooltip,
  IconButton,
} from "@mui/material";

import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";

const BangTongHopDGTX = ({
  showWeeks,
  selectedSemester,
  hocKyMap,
  students,
  setStudents,
  namHocKey,
  selectedClass,
  selectedSubject,
  setDgtxMucDatForClass,
}) => {
  // =====================================================
  // MỞ RỘNG / THU HẸP TUẦN
  // =====================================================

  const [expandedWeeks, setExpandedWeeks] = useState([]);

  const toggleWeek = (weekNum) => {
    setExpandedWeeks((prev) =>
      prev.includes(weekNum)
        ? prev.filter((week) => week !== weekNum)
        : [...prev, weekNum]
    );
  };

  const isWeekExpanded = (weekNum) =>
    expandedWeeks.includes(weekNum);

  // =====================================================
  // THÔNG TIN HỌC KỲ
  // =====================================================

  const {
    from: startWeek,
    to: endWeek,
  } = hocKyMap[selectedSemester] || {
    from: 1,
    to: 9,
  };

  const totalWeeks = endWeek - startWeek + 1;

  const subjectKey =
    selectedSubject === "Công nghệ"
      ? "CongNghe"
      : "TinHoc";

  // =====================================================
  // CÁC LOẠI ĐÁNH GIÁ
  // =====================================================

  const assessmentTypes = [
    {
      key: "DG",
      label: "ĐGI",
      description: "Đánh giá thường xuyên",
    },
    {
      key: "BC",
      label: "BCU",
      description: "Kiểm tra bài cũ",
    },
    {
      key: "BT",
      label: "BTA",
      description: "Bài tập tuần",
    },
    {
      key: "PH",
      label: "PHI",
      description: "Phiếu học tập",
    },
    {
      key: "GA",
      label: "GAM",
      description: "Điểm trò chơi",
    },
    {
      key: "DT",
      label: "ĐTR",
      description: "Điểm đấu trường kiến thức",
    },
  ];

  // =====================================================
  // HÀM CHUYỂN ĐỔI KẾT QUẢ
  // =====================================================

  const toShort = (statusStr) => {
    const value = String(statusStr ?? "").trim();

    if (
      value === "T" ||
      value === "H" ||
      value === "C"
    ) {
      return value;
    }

    if (value === "Hoàn thành tốt") return "T";
    if (value === "Hoàn thành") return "H";
    if (value === "Chưa hoàn thành") return "C";

    return value;
  };

  const hasValue = (value) =>
    value !== undefined &&
    value !== null &&
    value !== "";

  // =====================================================
  // MÀU SẮC KẾT QUẢ
  // =====================================================

  const getResultColor = (value) => {
    const shortValue = toShort(value);

    if (shortValue === "T") return "#15803d";
    if (shortValue === "H") return "#1976d2";
    if (shortValue === "C") return "#dc2626";

    return "inherit";
  };

  // =====================================================
  // LẤY DỮ LIỆU ĐÁNH GIÁ CỦA MỘT HỌC SINH TRONG TUẦN
  // =====================================================

  const getWeekData = (student, weekNum) => {
    const weekId = `tuan_${weekNum}`;

    const raw =
      student.statusByWeek?.[weekId] || {};

    // ĐÁNH GIÁ THƯỜNG XUYÊN
    const hs =
      raw && typeof raw === "object"
        ? raw.hs || ""
        : raw || "";

    const hsShort = toShort(hs);

    // KIỂM TRA BÀI CŨ
    const ktbcDiem =
      raw?.KTBC_diem ??
      raw?.TN_diem ??
      student[`Tuan_${weekNum}_KTBC`] ??
      "";

    // BÀI TẬP GIÁO VIÊN
    const gv =
      raw && typeof raw === "object"
        ? raw.gv || ""
        : "";

    const gvShort = toShort(gv);

    // PHIẾU HỌC TẬP
    const phtDiem =
      raw?.PHT_diem ??
      student[`Tuan_${weekNum}_PHT`] ??
      "";

    // GAME
    const gameDiem =
      raw?.GAME_diem ??
      student?.[subjectKey]?.game?.[weekId]?.GAME_diem ??
      student?.game?.[weekId]?.GAME_diem ??
      student[`Tuan_${weekNum}_GAME`] ??
      "";

    // ĐẤU TRƯỜNG KIẾN THỨC
    const dtDiem =
      raw?.DT_diem ??
      student?.[subjectKey]?.dauTruong?.[weekId]?.DT_diem ??
      student?.dauTruong?.[weekId]?.DT_diem ??
      student[`Tuan_${weekNum}_DT`] ??
      "";

    return {
      DG: hsShort,
      BC: ktbcDiem,
      BT: gvShort,
      PH: phtDiem,
      GA: gameDiem,
      DT: dtDiem,
    };
  };

  // =====================================================
  // XÁC ĐỊNH CÁC CỘT CÓ DỮ LIỆU TRONG TỪNG TUẦN
  // =====================================================
  // Thu hẹp: chỉ hiển thị cột có dữ liệu ở ÍT NHẤT
  // MỘT học sinh trong tuần đó.
  //
  // Mở rộng: luôn hiển thị đủ 6 cột.
  // =====================================================

  const weekConfigs = useMemo(() => {
    return Array.from(
      { length: totalWeeks },
      (_, index) => {
        const weekNum = startWeek + index;

        const expanded =
          expandedWeeks.includes(weekNum);

        const availableTypes = assessmentTypes.filter(
          (type) =>
            (students || []).some((student) => {
              const data = getWeekData(
                student,
                weekNum
              );

              return hasValue(data[type.key]);
            })
        );

        return {
          weekNum,
          expanded,
          visibleTypes: expanded
            ? assessmentTypes
            : availableTypes,
        };
      }
    );
  }, [
    students,
    startWeek,
    totalWeeks,
    expandedWeeks,
    subjectKey,
  ]);

  // =====================================================
  // TÍNH MỨC ĐẠT CHUNG
  // =====================================================

  const calculateCombinedResult = (hsValue, gvValue) => {
    const hs = String(hsValue || "").trim();
    const gv = String(gvValue || "").trim();

    if (!hs && gv) return gv;
    if (!gv) return hs;

    if (hs === "T" && gv === "T") return "T";
    if (hs === "H" && gv === "T") return "T";
    if (hs === "C" && gv === "T") return "H";

    if (hs === "T" && gv === "H") return "H";
    if (hs === "H" && gv === "H") return "H";
    if (hs === "C" && gv === "H") return "H";

    if (hs === "T" && gv === "C") return "H";
    if (hs === "H" && gv === "C") return "C";
    if (hs === "C" && gv === "C") return "C";

    return hs;
  };

  // =====================================================
  // CHỌN GIÁO VIÊN HÀNG LOẠT
  // =====================================================

  const handleHeaderTeacherChange = (val) => {
    setStudents((prev) =>
      prev.map((student) => {
        const chung = calculateCombinedResult(
          student.xepLoai,
          val
        );

        return {
          ...student,
          dgtx_gv: val,
          dgtx: chung,
        };
      })
    );
  };

  // =====================================================
  // CẬP NHẬT ĐÁNH GIÁ HỌC SINH
  // =====================================================

  const handleStudentRatingChange = (
    student,
    newHS
  ) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (
          s.maDinhDanh !== student.maDinhDanh
        ) {
          return s;
        }

        const updated = {
          ...s,
          xepLoai: newHS,
        };

        const hs = newHS;
        const gv = updated.dgtx_gv;

        const diemMap = {
          T: 3,
          H: 2,
          C: 1,
        };

        let chung = hs || gv;

        if (hs && gv) {
          const avg =
            (diemMap[hs] + diemMap[gv]) / 2;

          if (avg >= 2.5) chung = "T";
          else if (avg >= 1.5) chung = "H";
          else chung = "C";
        }

        updated.dgtx = chung;

        return updated;
      })
    );
  };

  // =====================================================
  // CẬP NHẬT ĐÁNH GIÁ GIÁO VIÊN
  // =====================================================

  const handleTeacherRatingChange = (
    student,
    newVal
  ) => {
    const chung = calculateCombinedResult(
      student.xepLoai,
      newVal
    );

    setStudents((prev) =>
      prev.map((s) =>
        s.maDinhDanh === student.maDinhDanh
          ? {
              ...s,
              dgtx_gv: newVal,
              dgtx: chung,
            }
          : s
      )
    );

    // CẬP NHẬT CONTEXT
    if (setDgtxMucDatForClass) {
      const classKey = (
        selectedClass || ""
      ).replace(/\./g, "_");

      const mapTerm = {
        "Giữa kỳ I": "GKI",
        "Cuối kỳ I": "CKI",
        "Giữa kỳ II": "GKII",
        "Cuối năm": "CN",
      };

      const termDoc =
        mapTerm[selectedSemester] || "CN";

      setDgtxMucDatForClass(
        namHocKey,
        classKey,
        subjectKey,
        termDoc,
        {
          [student.maDinhDanh]: chung || "",
        }
      );
    }
  };

  // =====================================================
  // STYLE HEADER
  // =====================================================

  const headerSx = {
    backgroundColor: "#1976d2",
    color: "#fff",
    fontWeight: 700,
    whiteSpace: "nowrap",
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <TableContainer
      component={Paper}
      elevation={1}
      sx={{
        width: "100%",
        maxWidth: "100%",
        maxHeight: "calc(100vh - 220px)",
        overflowX: "auto",
        overflowY: "auto",
        display: "block",
      }}
    >
      <Table
        stickyHeader
        size="small"
        sx={{
          width: showWeeks ? "max-content" : "fit-content",
          minWidth: showWeeks ? "100%" : "auto",
          margin: showWeeks ? 0 : "0 auto",
          tableLayout: "auto",
          borderCollapse: "separate",
          borderSpacing: 0,
          border: "1px solid #e0e0e0",

          "& td, & th": {
            borderRight: "1px solid #e0e0e0",
            borderBottom: "1px solid #e0e0e0",
            whiteSpace: "nowrap",
          },

          "& th:last-child, & td:last-child": {
            borderRight: "1px solid #e0e0e0",
          },

          "& .week-cell": {
            width: 55,
            minWidth: 55,
            maxWidth: 55,
            padding: "6px 4px",
            textAlign: "center",
            fontSize: 14,
            boxSizing: "border-box",
          },
        }}
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <TableHead>
          {/* HÀNG HEADER 1 */}
          <TableRow>
            {/* STT */}
            <TableCell
              rowSpan={2}
              align="center"
              sx={{
                ...headerSx,
                width: 45,
                minWidth: 45,
                maxWidth: 45,
                position: "sticky",
                top: 0,
                left: 0,
                zIndex: 12,
              }}
            >
              STT
            </TableCell>

            {/* HỌ VÀ TÊN */}
            <TableCell
              rowSpan={2}
              align="center"
              sx={{
                ...headerSx,
                width: 220,
                minWidth: 220,
                maxWidth: 220,
                position: "sticky",
                top: 0,
                left: 45,
                zIndex: 12,
              }}
            >
              HỌ VÀ TÊN
            </TableCell>

            {/* NHÓM TUẦN */}
            {showWeeks &&
              weekConfigs.map((week) => {
                const columnCount =
                  week.visibleTypes.length;

                return (
                  <TableCell
                    key={week.weekNum}
                    align="center"
                    colSpan={Math.max(
                      columnCount,
                      1
                    )}
                    sx={{
                      ...headerSx,
                      padding: "3px 5px",
                      position: "sticky",
                      top: 0,
                      zIndex: 8,
                    }}
                  >
                    <Box
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      gap={0.5}
                    >
                      <Typography
                        sx={{
                          color: "#fff",
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        TUẦN {week.weekNum}
                      </Typography>

                      <Tooltip
                        title={
                          week.expanded
                            ? "Thu hẹp tuần"
                            : "Mở rộng đủ 6 loại đánh giá"
                        }
                        arrow
                      >
                        <IconButton
                          size="small"
                          onClick={() =>
                            toggleWeek(week.weekNum)
                          }
                          sx={{
                            color: "#fff",
                            p: 0.25,
                            "&:hover": {
                              backgroundColor:
                                "rgba(255,255,255,0.18)",
                            },
                          }}
                        >
                          {week.expanded ? (
                            <ExpandLessRoundedIcon
                              fontSize="small"
                            />
                          ) : (
                            <ExpandMoreRoundedIcon
                              fontSize="small"
                            />
                          )}
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                );
              })}

            {/* HỌC SINH */}
            <TableCell
              rowSpan={2}
              align="center"
              sx={{
                ...headerSx,
                width: 65,
                minWidth: 65,
              }}
            >
              Học sinh
            </TableCell>

            {/* GIÁO VIÊN */}
            <TableCell
              rowSpan={2}
              align="center"
              sx={{
                ...headerSx,
                width: 75,
                minWidth: 75,
                px: 0.5,
              }}
            >
              <Box
                display="flex"
                alignItems="center"
                justifyContent="center"
                gap={0.3}
              >
                <Typography
                  sx={{
                    color: "#fff",
                    fontSize: 13,
                  }}
                >
                  Giáo viên
                </Typography>

                <FormControl
                  variant="standard"
                  sx={{
                    m: 0,
                    minWidth: 16,
                  }}
                >
                  <Select
                    defaultValue=""
                    displayEmpty
                    disableUnderline
                    onChange={(e) =>
                      handleHeaderTeacherChange(
                        e.target.value
                      )
                    }
                    renderValue={() => (
                      <span
                        style={{
                          fontSize: 18,
                          lineHeight: 1,
                          color: "#fff",
                        }}
                      >
                        ▾
                      </span>
                    )}
                    sx={{
                      width: 16,
                      minWidth: 16,
                      color: "#fff",
                      "& .MuiSelect-select": {
                        padding: "0 !important",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      },
                      "& .MuiSelect-icon": {
                        display: "none",
                      },
                    }}
                  >
                    <MenuItem value="">
                      <em>-</em>
                    </MenuItem>
                    <MenuItem value="T">T</MenuItem>
                    <MenuItem value="H">H</MenuItem>
                    <MenuItem value="C">C</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </TableCell>

            {/* MỨC ĐẠT */}
            <TableCell
              rowSpan={2}
              align="center"
              sx={{
                ...headerSx,
                width: 65,
                minWidth: 65,
              }}
            >
              Mức đạt
            </TableCell>
          </TableRow>

          {/* HÀNG HEADER 2: CÁC LOẠI ĐÁNH GIÁ */}
          <TableRow>
            {showWeeks &&
              weekConfigs.map((week) => {
                // Nếu tuần chưa có dữ liệu nào và đang thu hẹp,
                // hiển thị một cột dấu gạch để giữ cấu trúc bảng.
                const types =
                  week.visibleTypes.length > 0
                    ? week.visibleTypes
                    : [];

                if (types.length === 0) {
                  return (
                    <TableCell
                      key={`empty-${week.weekNum}`}
                      align="center"
                      className="week-cell"
                      sx={{
                        ...headerSx,
                        position: "sticky",
                        top: 33,
                        zIndex: 7,
                        color: "rgba(255,255,255,0.8)",
                      }}
                    >
                      –
                    </TableCell>
                  );
                }

                return types.map((type) => (
                  <TableCell
                    key={`${week.weekNum}-${type.key}`}
                    align="center"
                    className="week-cell"
                    sx={{
                      ...headerSx,
                      position: "sticky",
                      top: 33,
                      zIndex: 7,
                    }}
                  >
                    <Tooltip
                      title={type.description}
                      arrow
                      placement="top"
                    >
                      <Box
                        component="span"
                        sx={{
                          display: "inline-block",
                          width: "100%",
                          cursor: "help",
                        }}
                      >
                        {type.label}
                      </Box>
                    </Tooltip>
                  </TableCell>
                ));
              })}
          </TableRow>
        </TableHead>

        {/* ================================================= */}
        {/* BODY */}
        {/* ================================================= */}

        <TableBody>
          {(students || []).map((student, idx) => {
            const isSpecialNote = [
              "khuyết tật",
              "chuyển trường",
              "bỏ học",
            ].includes(
              String(student.ghiChu || "")
                .trim()
                .toLowerCase()
            );

            const rowBackground = isSpecialNote
              ? "#f3f3f3"
              : "#fff";

            return (
              <TableRow
                key={student.maDinhDanh}
                hover
                sx={{
                  backgroundColor: rowBackground,

                  "& td": {
                    color: isSpecialNote
                      ? "red"
                      : "inherit",
                  },

                  "&:hover": {
                    backgroundColor: isSpecialNote
                      ? "#d6d6d6"
                      : "rgba(25,118,210,0.05)",
                  },
                }}
              >
                {/* STT */}
                <TableCell
                  align="center"
                  sx={{
                    position: "sticky",
                    left: 0,
                    zIndex: 4,
                    width: 45,
                    minWidth: 45,
                    maxWidth: 45,
                    backgroundColor: rowBackground,
                  }}
                >
                  {student.stt}
                </TableCell>

                {/* HỌ VÀ TÊN */}
                <TableCell
                  align="left"
                  sx={{
                    position: "sticky",
                    left: 45,
                    zIndex: 4,
                    width: 220,
                    minWidth: 220,
                    maxWidth: 220,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    backgroundColor: rowBackground,
                  }}
                >
                  {student.hoVaTen}
                </TableCell>

                {/* CÁC CỘT TUẦN */}
                {showWeeks &&
                  weekConfigs.map((week) => {
                    const weekData = getWeekData(
                      student,
                      week.weekNum
                    );

                    // TUẦN KHÔNG CÓ LOẠI ĐÁNH GIÁ NÀO
                    if (
                      week.visibleTypes.length === 0
                    ) {
                      return (
                        <TableCell
                          key={week.weekNum}
                          align="center"
                          className="week-cell"
                          sx={{
                            color: "#bdbdbd",
                            backgroundColor: rowBackground,
                          }}
                        >
                          –
                        </TableCell>
                      );
                    }

                    // CHỈ HIỂN THỊ CÁC CỘT ĐƯỢC XÁC ĐỊNH
                    return week.visibleTypes.map(
                      (type) => {
                        const value =
                          weekData[type.key];

                        return (
                          <TableCell
                            key={`${week.weekNum}-${type.key}`}
                            align="center"
                            className="week-cell"
                            sx={{
                              backgroundColor: rowBackground,
                              color: hasValue(value)
                                ? getResultColor(value)
                                : "#bdbdbd",
                            }}
                          >
                            {hasValue(value)
                              ? value
                              : ""}
                          </TableCell>
                        );
                      }
                    );
                  })}

                {/* ================================================= */}
                {/* XẾP LOẠI HỌC SINH */}
                {/* ================================================= */}

                <TableCell
                  align="center"
                  sx={{
                    px: 1,
                    backgroundColor: rowBackground,
                    color:
                      student.xepLoai === "C"
                        ? "#dc2626"
                        : (theme) =>
                            theme.palette.primary.main,
                  }}
                >
                  <FormControl
                    variant="standard"
                    fullWidth
                    sx={{
                      "& .MuiSelect-icon": {
                        opacity: 0,
                        transition: "0.2s",
                      },
                      "&:hover .MuiSelect-icon": {
                        opacity: 1,
                      },
                    }}
                  >
                    <Select
                      value={student.xepLoai || ""}
                      onChange={(e) =>
                        handleStudentRatingChange(
                          student,
                          e.target.value
                        )
                      }
                      disableUnderline
                      sx={{
                        textAlign: "center",
                        "& .MuiSelect-select": {
                          py: 0.5,
                          fontSize: 14,
                          color:
                            student.xepLoai === "C"
                              ? "#dc2626"
                              : (theme) =>
                                  theme.palette.primary.main,
                        },
                      }}
                    >
                      <MenuItem value="">
                        <em>-</em>
                      </MenuItem>
                      <MenuItem value="T">T</MenuItem>
                      <MenuItem value="H">H</MenuItem>
                      <MenuItem value="C">C</MenuItem>
                    </Select>
                  </FormControl>
                </TableCell>

                {/* ================================================= */}
                {/* GIÁO VIÊN */}
                {/* ================================================= */}

                <TableCell
                  align="center"
                  sx={{
                    px: 1,
                    backgroundColor: rowBackground,
                    color:
                      student.dgtx_gv === "C"
                        ? "#dc2626"
                        : (theme) =>
                            theme.palette.primary.main,
                  }}
                >
                  <FormControl
                    variant="standard"
                    fullWidth
                    sx={{
                      "& .MuiSelect-icon": {
                        opacity: 0,
                        transition:
                          "opacity 0.2s ease",
                      },
                      "&:hover .MuiSelect-icon": {
                        opacity: 1,
                      },
                    }}
                  >
                    <Select
                      value={student.dgtx_gv || ""}
                      onChange={(e) =>
                        handleTeacherRatingChange(
                          student,
                          e.target.value
                        )
                      }
                      disableUnderline
                      id={`teacher-dgtx-${idx}`}
                      sx={{
                        textAlign: "center",
                        px: 1,
                        "& .MuiSelect-select": {
                          py: 0.5,
                          fontSize: 14,
                          color:
                            student.dgtx_gv === "C"
                              ? "#dc2626"
                              : (theme) =>
                                  theme.palette.primary.main,
                        },
                      }}
                    >
                      <MenuItem value="">
                        <em>-</em>
                      </MenuItem>
                      <MenuItem value="T">T</MenuItem>
                      <MenuItem value="H">H</MenuItem>
                      <MenuItem value="C">C</MenuItem>
                    </Select>
                  </FormControl>
                </TableCell>

                {/* ================================================= */}
                {/* MỨC ĐẠT CHUNG */}
                {/* ================================================= */}

                <TableCell
                  align="center"
                  sx={{
                    backgroundColor: rowBackground,
                    color:
                      student.dgtx === "C"
                        ? "#dc2626"
                        : student.dgtx === "T"
                          ? "#15803d"
                          : student.dgtx === "H"
                            ? "#1976d2"
                            : "inherit",
                  }}
                >
                  {student.dgtx || ""}
                </TableCell>
              </TableRow>
            );
          })}

          {/* KHÔNG CÓ HỌC SINH */}
          {(!students || students.length === 0) && (
            <TableRow>
              <TableCell
                colSpan={
                  5 +
                  (showWeeks
                    ? weekConfigs.reduce(
                        (sum, week) =>
                          sum +
                          Math.max(
                            week.visibleTypes.length,
                            1
                          ),
                        0
                      )
                    : 0)
                }
                align="center"
                sx={{
                  py: 4,
                  color: "text.secondary",
                }}
              >
                Chưa có dữ liệu học sinh.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default BangTongHopDGTX;
