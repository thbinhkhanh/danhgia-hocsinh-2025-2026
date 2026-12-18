import React from "react";
import dayjs from "dayjs";
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

const AbsentSummaryTable = ({
  students,
  getStudentAbsentDates,
}) => {
  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        border: "1px solid #e2e8f0",
        overflowX: "auto",
      }}
    >
      <Table
        size="small"
        sx={{
          minWidth: 670,
          tableLayout: "fixed",
        }}
      >
        <TableHead>
          <TableRow>
            {/* STT */}
            <TableCell
              align="center"
              sx={{
                width: 50,
                minWidth: 50,
                maxWidth: 50,
                bgcolor: "#f1f5f9",
                fontWeight: 700,
                borderRight: "1px solid #cbd5e1",
                borderBottom: "1px solid #cbd5e1",
              }}
            >
              STT
            </TableCell>

            {/* HỌ VÀ TÊN */}
            <TableCell
              sx={{
                width: 200,
                minWidth: 200,
                maxWidth: 200,
                bgcolor: "#f1f5f9",
                fontWeight: 700,
                textAlign: "center",
                borderRight: "1px solid #cbd5e1",
                borderBottom: "1px solid #cbd5e1",
              }}
            >
              HỌ VÀ TÊN
            </TableCell>

            {/* SỐ NGÀY VẮNG */}
            <TableCell
              align="center"
              sx={{
                width: 50,
                minWidth: 50,
                maxWidth: 50,
                bgcolor: "#f1f5f9",
                fontWeight: 700,
                borderRight: "1px solid #cbd5e1",
                borderBottom: "1px solid #cbd5e1",
              }}
            >
              VẮNG
            </TableCell>

            {/* NGÀY VẮNG */}
            <TableCell
              sx={{
                width: 300,
                minWidth: 300,
                maxWidth: 300,
                bgcolor: "#f1f5f9",
                fontWeight: 700,
                textAlign: "center",
                borderBottom: "1px solid #cbd5e1",
              }}
            >
              NGÀY VẮNG
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {students.map((student) => {
            const absentDates =
              getStudentAbsentDates(student);

            return (
              <TableRow
                key={student.maDinhDanh}
                hover
              >
                {/* STT */}
                <TableCell
                  align="center"
                  sx={{
                    width: 50,
                    minWidth: 50,
                    maxWidth: 50,
                    borderRight: "1px solid #e2e8f0",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  {student.stt}
                </TableCell>

                {/* HỌ VÀ TÊN */}
                <TableCell
                  sx={{
                    width: 200,
                    minWidth: 200,
                    maxWidth: 200,
                    fontWeight: 400,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    borderRight: "1px solid #e2e8f0",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  {student.hoVaTen}
                </TableCell>

                {/* SỐ NGÀY VẮNG */}
                <TableCell
                  align="center"
                  sx={{
                    width: 50,
                    minWidth: 50,
                    maxWidth: 50,
                    borderRight: "1px solid #e2e8f0",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <Typography
                    sx={{
                      fontWeight: 700,
                      color:
                        absentDates.length > 0
                          ? "#d32f2f"
                          : "#16a34a",
                    }}
                  >
                    {absentDates.length}
                  </Typography>
                </TableCell>

                {/* NGÀY VẮNG */}
                <TableCell
                  sx={{
                    width: 300,
                    minWidth: 300,
                    maxWidth: 300,
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  {absentDates.length > 0 ? (
                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 0.6,
                      }}
                    >
                      {absentDates.map((date) => (
                        <Box
                          key={date}
                          sx={{
                            px: 0.9,
                            py: 0.35,
                            borderRadius: 1,
                            bgcolor: "#fef2f2",
                            color: "#dc2626",
                            fontSize: 13,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {dayjs(date).format("DD/MM")}
                        </Box>
                      ))}
                    </Box>
                  ) : (
                    <Typography
                      sx={{
                        color: "#94a3b8",
                        fontSize: 13,
                      }}
                    >
                      —
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default AbsentSummaryTable;