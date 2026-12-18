import React from "react";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Paper,
  Typography,
} from "@mui/material";

const DeleteClassDialog = ({
  deleteClassDialogOpen,
  setDeleteClassDialogOpen,
  setSelectedClassesToDelete,
  classes,
  selectedClassesToDelete,
  handleToggleAllDeleteClasses,
  handleToggleDeleteClass,
  handleDeleteClass,
}) => {
  return (
    <Dialog
      open={deleteClassDialogOpen}
      onClose={() => {
        setDeleteClassDialogOpen(false);
        setSelectedClassesToDelete([]);
      }}
      fullWidth
      maxWidth={false}
      PaperProps={{
        sx: {
          width: "320px",
          maxWidth: "calc(100% - 32px)",
          borderRadius: 3,
        },
      }}
    >
      {/* TIÊU ĐỀ */}
      <DialogTitle
        sx={{
          fontWeight: "bold",
          color: "#1976d2",
          textAlign: "center",
          pb: 1,
        }}
      >
        XÓA LỚP
      </DialogTitle>

      <DialogContent>
        {/* CHỌN TẤT CẢ */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 1,
            py: 0.5,
          }}
        >
          <FormControlLabel
            control={
              <Checkbox
                checked={
                  classes.length > 0 &&
                  selectedClassesToDelete.length === classes.length
                }
                indeterminate={
                  selectedClassesToDelete.length > 0 &&
                  selectedClassesToDelete.length < classes.length
                }
                onChange={handleToggleAllDeleteClasses}
                color="error"
                disabled={classes.length === 0}
              />
            }
            label={
              <Typography fontWeight={600}>
                Chọn tất cả
              </Typography>
            }
          />

          <Typography
            variant="body2"
            sx={{
              color: "#64748b",
              fontWeight: 500,
            }}
          >
            Đã chọn: {selectedClassesToDelete.length}/{classes.length}
          </Typography>
        </Box>

        <Divider />

        {/* DANH SÁCH LỚP THEO KHỐI */}
        <Box
          sx={{
            mt: 1.5,
            maxHeight: 380,
            overflowY: "auto",
          }}
        >
          {classes.length === 0 ? (
            <Typography
              sx={{
                textAlign: "center",
                py: 4,
                color: "#64748b",
              }}
            >
              Chưa có lớp nào.
            </Typography>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, minmax(120px, 1fr))",
                  sm: "repeat(3, minmax(130px, 1fr))",
                  md: "repeat(5, minmax(120px, 1fr))",
                },
                gap: 1,
                alignItems: "start",
              }}
            >
              {Object.entries(
                classes.reduce((groups, cls) => {
                  /*
- Ví dụ:
- 4.1 -> khối 4
- 4.2 -> khối 4
- 5.1 -> khối 5
- 5.6 -> khối 5
                  */
                  const grade = String(cls).split(".")[0];

                  if (!groups[grade]) {
                    groups[grade] = [];
                  }

                  groups[grade].push(cls);

                  return groups;
                }, {})
              )
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([grade, gradeClasses]) => (
                  <Paper
                    key={grade}
                    elevation={0}
                    sx={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 2,
                      overflow: "hidden",
                      backgroundColor: "#fff",
                    }}
                  >
                    {/* TÊN KHỐI */}
                    <Box
                      sx={{
                        py: 0.8,
                        textAlign: "center",
                        backgroundColor: "#f1f5f9",
                        borderBottom: "1px solid #e2e8f0",
                      }}
                    >
                      <Typography
                        sx={{
                          fontWeight: 700,
                          color: "#1976d2",
                          fontSize: "0.9rem",
                        }}
                      >
                        KHỐI {grade}
                      </Typography>
                    </Box>

                    {/* CÁC LỚP TRONG KHỐI */}
                    <Box
                      sx={{
                        p: 0.5,
                      }}
                    >
                      {gradeClasses
                        .sort((a, b) => {
                          const na = Number(
                            String(a).split(".")[1]
                          );

                          const nb = Number(
                            String(b).split(".")[1]
                          );

                          return na - nb;
                        })
                        .map((cls) => {
                          const checked =
                            selectedClassesToDelete.includes(cls);

                          return (
                            <Box
                              key={cls}
                              sx={{
                                width: "100%",
                                borderRadius: 1,
                                backgroundColor: checked
                                  ? "rgba(239, 68, 68, 0.08)"
                                  : "transparent",
                                transition: "background-color 0.15s",
                                "&:hover": {
                                  backgroundColor: checked
                                    ? "rgba(239, 68, 68, 0.12)"
                                    : "#f8fafc",
                                },
                              }}
                            >
                              <FormControlLabel
                                sx={{
                                  width: "100%",
                                  margin: 0,
                                  px: 0.5,
                                  py: 0.15,
                                }}
                                control={
                                  <Checkbox
                                    checked={checked}
                                    onChange={() =>
                                      handleToggleDeleteClass(cls)
                                    }
                                    color="error"
                                    size="small"
                                  />
                                }
                                label={
                                  <Typography
                                    sx={{
                                      fontWeight: 600,
                                      fontSize: "0.9rem",
                                      color: checked
                                        ? "#dc2626"
                                        : "#1e293b",
                                    }}
                                  >
                                    {cls}
                                  </Typography>
                                }
                              />
                            </Box>
                          );
                        })}
                    </Box>
                  </Paper>
                ))}
            </Box>
          )}
        </Box>
      </DialogContent>

      {/* NÚT HỦY / XÓA */}
      <DialogActions
        sx={{
          px: 3,
          pb: 2,
          pt: 1,
          gap: 1,
          justifyContent: "center",
        }}
      >
        <Button
          variant="outlined"
          onClick={() => {
            setDeleteClassDialogOpen(false);
            setSelectedClassesToDelete([]);
          }}
          sx={{
            textTransform: "none",
            borderRadius: "8px",
            minWidth: 100,
          }}
        >
          Hủy
        </Button>

        <Button
          variant="contained"
          color="error"
          disabled={selectedClassesToDelete.length === 0}
          onClick={handleDeleteClass}
          sx={{
            textTransform: "none",
            borderRadius: "8px",
            minWidth: 100,
            fontWeight: 700,
          }}
        >
          Xóa
          {selectedClassesToDelete.length > 0
            ? ` (${selectedClassesToDelete.length})`
            : ""}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DeleteClassDialog;