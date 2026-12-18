import React from "react";
import dayjs from "dayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";

const AttendanceDatePicker = ({
  attendanceDate,
  setAttendanceDate,
}) => {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        label="Ngày"
        value={dayjs(attendanceDate)}
        onChange={(newValue) => {
          if (!newValue) return;

          setAttendanceDate(
            newValue.format("YYYY-MM-DD")
          );
        }}
        format="DD/MM/YYYY"
        slotProps={{
          textField: {
            size: "small",
            sx: {
              width: {
                xs: 150,
                sm: 150,
              },
              flexShrink: 0,
              maxWidth: "none",
              mt: 1,

              "& .MuiInputBase-root": {
                height: 42,
                backgroundColor: "#fff",
                borderRadius: 1.5,
              },

              "& .MuiInputBase-input": {
                fontSize: 14,
                fontWeight: 500,
              },
            },
          },

          popper: {
            sx: {
              "& .MuiPaper-root": {
                width: 350,
                borderRadius: 2,
                boxShadow:
                  "0 8px 30px rgba(0,0,0,0.15)",
                border:
                  "1px solid #e5e7eb",
              },

              "& .MuiPickersCalendarHeader-root": {
                display: "grid",
                gridTemplateColumns: "1fr auto",
                alignItems: "center",
                width: "100%",
                boxSizing: "border-box",
                padding: "12px 10px 8px 18px",
                margin: 0,
              },

              "& .MuiPickersCalendarHeader-labelContainer": {
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                minWidth: 0,
                margin: 0,
                padding: 0,
              },

              "& .MuiPickersCalendarHeader-label": {
                fontSize: 17,
                fontWeight: 600,
                whiteSpace: "nowrap",
              },

              "& .MuiPickersArrowSwitcher-root": {
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                margin: 0,
                padding: 0,
              },

              "& .MuiPickersArrowSwitcher-button": {
                width: 38,
                height: 38,
                padding: 0,
                margin: 0,
                borderRadius: 1,

                "& .MuiSvgIcon-root": {
                  fontSize: 24,
                },

                "&:hover": {
                  backgroundColor: "#f1f5f9",
                },
              },

              "& .MuiDayCalendar-header": {
                marginTop: 3,
                marginBottom: 2,
              },

              "& .MuiDayCalendar-weekDayLabel": {
                fontSize: 14,
                fontWeight: 600,

                "&:nth-of-type(1)": {
                  fontSize: 0,
                  "&::after": {
                    content: '"Su"',
                    fontSize: 14,
                  },
                },

                "&:nth-of-type(2)": {
                  fontSize: 0,
                  "&::after": {
                    content: '"Mo"',
                    fontSize: 14,
                  },
                },

                "&:nth-of-type(3)": {
                  fontSize: 0,
                  "&::after": {
                    content: '"Tu"',
                    fontSize: 14,
                  },
                },

                "&:nth-of-type(4)": {
                  fontSize: 0,
                  "&::after": {
                    content: '"We"',
                    fontSize: 14,
                  },
                },

                "&:nth-of-type(5)": {
                  fontSize: 0,
                  "&::after": {
                    content: '"Th"',
                    fontSize: 14,
                  },
                },

                "&:nth-of-type(6)": {
                  fontSize: 0,
                  "&::after": {
                    content: '"Fr"',
                    fontSize: 14,
                  },
                },

                "&:nth-of-type(7)": {
                  fontSize: 0,
                  "&::after": {
                    content: '"Sa"',
                    fontSize: 14,
                  },
                },
              },

              "& .MuiPickersDay-root": {
                width: 42,
                height: 42,
                margin: "2px",
                fontSize: 24,
                fontWeight: 500,
              },

              "& .MuiPickersDay-root.Mui-selected": {
                fontSize: 24,
                fontWeight: 600,
              },
            },
          },
        }}
      />
    </LocalizationProvider>
  );
};

export default AttendanceDatePicker;