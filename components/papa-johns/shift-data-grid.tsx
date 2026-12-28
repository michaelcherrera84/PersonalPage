"use client";

import { DataGrid, GridActionsCellItem, type GridColDef } from "@mui/x-data-grid";
import Paper from "@mui/material/Paper";
import type { Shift } from "@/db/schema";
import { Dayjs } from "dayjs";
import { updateShiftAction } from "@/lib/actions/papa-johns/shift-actions";
import { Button, ButtonGroup, Typography, Dialog, DialogTitle, DialogContent, DialogActions } from "@mui/material";
import { useState } from "react";
import { DateFilter, getDateRange } from "@/lib/utils/date-utils";
import { currencyFormatter } from "@/lib/utils/currency-utils";
import { DateTimeEditCell } from "@/components/date-time-edit-cell";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import CalculateIcon from "@mui/icons-material/Calculate";
import TextField from "@mui/material/TextField";
import type { SubmitEvent } from "react";
import { calculateShiftAction } from "@/lib/actions/papa-johns/shift-actions";

type EditableShift = Omit<
    Shift,
    | "storeHrs"
    | "roadHrs"
    | "miles"
    | "driverInStorePay"
    | "onRoadPay"
    | "mileage"
    | "cashTips"
    | "ccTips"
    | "mileageCost"
> & {
    storeHrs: number | string | null;
    roadHrs: number | string | null;
    miles: number | string | null;
    driverInStorePay: number | string | null;
    onRoadPay: number | string | null;
    mileage: number | string | null;
    cashTips: number | string | null;
    ccTips: number | string | null;
    mileageCost: number | string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Chicago",
});

/** Totals the selected shifts and derives combined earnings and earnings per hour. */
function calculateTotals(rows: Shift[]) {
    const ratings = rows
        .map((row) => row.averageRating)
        .filter((rating): rating is number => rating !== null && rating !== undefined);

    const totals = {
        storeHrs: rows.reduce((sum, row) => sum + (row.storeHrs ?? 0), 0),
        roadHrs: rows.reduce((sum, row) => sum + (row.roadHrs ?? 0), 0),
        miles: rows.reduce((sum, row) => sum + (row.miles ?? 0), 0),
        driverInStorePay: rows.reduce((sum, row) => sum + (row.driverInStorePay ?? 0), 0),
        onRoadPay: rows.reduce((sum, row) => sum + (row.onRoadPay ?? 0), 0),
        mileage: rows.reduce((sum, row) => sum + (row.mileage ?? 0), 0),
        cashTips: rows.reduce((sum, row) => sum + (row.cashTips ?? 0), 0),
        ccTips: rows.reduce((sum, row) => sum + (row.ccTips ?? 0), 0),
        mileageCost: rows.reduce((sum, row) => sum + (row.mileageCost ?? 0), 0),
        averageRating: ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : null,
    };

    const totalHours = totals.storeHrs + totals.roadHrs;
    const grossPay = totals.driverInStorePay + totals.onRoadPay;
    const totalTips = totals.cashTips + totals.ccTips;
    const netEarnings = grossPay + totalTips + totals.mileage - totals.mileageCost;

    return {
        ...totals,
        totalHours,
        grossPay,
        totalTips,
        netEarnings,
        earningsPerHour: totalHours > 0 ? netEarnings / totalHours : 0,
    };
}

/** Renders editable shift history, date filters, and totals for the filtered shifts. */
export default function ShiftDataGrid({ rows }: { rows: Shift[] }) {
    const columns: GridColDef[] = [
        {
            field: "start",
            headerName: "Start",
            headerAlign: "center",
            width: 130,
            editable: true,
            valueFormatter: (value) => (value ? dateFormatter.format(value) : ""),
            renderEditCell: (params) => <DateTimeEditCell {...params} />,
        },
        {
            field: "end",
            headerName: "End",
            headerAlign: "center",
            width: 180,
            editable: true,
            valueFormatter: (value) => (value ? dateFormatter.format(value) : ""),
            renderEditCell: (params) => <DateTimeEditCell {...params} />,
        },
        {
            field: "storeHrs",
            headerName: "Store Hours",
            headerAlign: "center",
            type: "number",
            width: 120,
            editable: true,
            align: "right",
        },
        {
            field: "roadHrs",
            headerName: "Road Hours",
            headerAlign: "center",
            type: "number",
            width: 120,
            editable: true,
            align: "right",
        },
        {
            field: "miles",
            headerName: "Miles",
            headerAlign: "center",
            type: "number",
            width: 100,
            editable: true,
            align: "right",
        },
        {
            field: "driverInStorePay",
            headerName: "In-Store Pay",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "onRoadPay",
            headerName: "On-Road Pay",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "mileage",
            headerName: "Mileage Pay",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "cashTips",
            headerName: "Cash Tips",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "ccTips",
            headerName: "CC Tips",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "mileageCost",
            headerName: "Mileage Cost",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "averageRating",
            headerName: "Average Rating",
            headerAlign: "center",
            type: "number",
            width: 130,
            align: "right",
        },
        {
            field: "actions",
            type: "actions",
            headerName: "Actions",
            width: 100,
            getActions: (params) => [
                <GridActionsCellItem
                    key="calculate"
                    icon={<CalculateIcon />}
                    label="Calculate"
                    onClick={() => {
                        setSelectedShift(params.row as Shift);
                        setShowCalculateDialog(true);
                    }}
                />,
            ],
        },
    ];

    const [activeFilter, setActiveFilter] = useState<DateFilter>("week");
    const [allRows, setAllRows] = useState(rows);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [customStart, setCustomStart] = useState<Dayjs | null>(null);
    const [customEnd, setCustomEnd] = useState<Dayjs | null>(null);
    const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
    const [showCalculateDialog, setShowCalculateDialog] = useState(false);
    const [calculating, setCalculating] = useState(false);

    const { start, end } = getDateRange(
        activeFilter,
        activeFilter === "custom" && customStart && customEnd ? [customStart, customEnd] : undefined,
    );

    const filteredRows = allRows.filter((row) => row.start >= start && row.start < end);

    const totals = calculateTotals(filteredRows);

    /** Converts editable grid values to finite numbers, mapping blanks to null. */
    function toNumberOrNull(value: unknown): number | null {
        if (value === "" || value === null || value === undefined) {
            return null;
        }

        const number = Number(value);

        return Number.isFinite(number) ? number : null;
    }

    /** Normalizes and saves an edited shift row, then updates the local grid data. */
    async function processShiftRowUpdate(updatedRow: EditableShift) {
        const parsedRow: Shift = {
            ...updatedRow,
            storeHrs: toNumberOrNull(updatedRow.storeHrs),
            roadHrs: toNumberOrNull(updatedRow.roadHrs),
            miles: toNumberOrNull(updatedRow.miles),
            driverInStorePay: toNumberOrNull(updatedRow.driverInStorePay),
            onRoadPay: toNumberOrNull(updatedRow.onRoadPay),
            mileage: toNumberOrNull(updatedRow.mileage),
            cashTips: toNumberOrNull(updatedRow.cashTips),
            ccTips: toNumberOrNull(updatedRow.ccTips),
            mileageCost: toNumberOrNull(updatedRow.mileageCost),
        };

        const response = await updateShiftAction(parsedRow);

        if (!response.success) {
            throw new Error(response.message);
        }

        setAllRows((currentRows) => currentRows.map((row) => (row.id === parsedRow.id ? parsedRow : row)));

        return parsedRow;
    }

    /** Logs and displays errors raised while saving an edited shift row. */
    function handleProcessRowUpdateError(error: Error) {
        console.error("Failed to update shift:", error);
        alert(error.message);
    }

    /** Handles the selection of a date range filter. */
    function handleDateRangeSelection(filter: DateFilter) {
        setActiveFilter(filter);

        if (filter !== "custom") {
            setCustomStart(null);
            setCustomEnd(null);
        }

        setShowDatePicker(false);
    }

    /** Handles the calculation of shift data. */
    async function handleCalculateShift(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!selectedShift) return;

        setCalculating(true);

        try {
            const formData = new FormData(event.currentTarget);

            const response = await calculateShiftAction(selectedShift, formData);

            if (!response.success || !response.data) {
                throw new Error(response.message);
            }

            setAllRows((currentRows) =>
                currentRows.map((row) => (row.id === response.data!.id ? response.data! : row)),
            );

            setShowCalculateDialog(false);
            setSelectedShift(null);
        } catch (error) {
            console.error("Failed to calculate shift:", error);
            alert(error instanceof Error ? error.message : "Failed to calculate shift.");
        } finally {
            setCalculating(false);
        }
    }

    return (
        <div className="mt-8">
            <div className="hidden sm:block">
                <ButtonGroup variant="outlined" className="m-0 md:ml-8">
                    <Button
                        variant={activeFilter === "today" ? "contained" : "outlined"}
                        onClick={() => handleDateRangeSelection("today")}
                    >
                        Today
                    </Button>

                    <Button
                        variant={activeFilter === "week" ? "contained" : "outlined"}
                        onClick={() => handleDateRangeSelection("week")}
                    >
                        This Week
                    </Button>

                    <Button
                        variant={activeFilter === "payPeriod" ? "contained" : "outlined"}
                        onClick={() => handleDateRangeSelection("payPeriod")}
                    >
                        This Pay Period
                    </Button>

                    <Button
                        variant={activeFilter === "lastPayPeriod" ? "contained" : "outlined"}
                        onClick={() => handleDateRangeSelection("lastPayPeriod")}
                    >
                        Last Pay Period
                    </Button>

                    <Button
                        variant={activeFilter === "month" ? "contained" : "outlined"}
                        onClick={() => handleDateRangeSelection("month")}
                    >
                        This Month
                    </Button>

                    <Button
                        variant={activeFilter === "custom" ? "contained" : "outlined"}
                        onClick={() => setShowDatePicker(true)}
                    >
                        {!(customStart && customEnd)
                            ? "Custom"
                            : `${customStart.format("M/D/YYYY")} - ${customEnd.format("M/D/YYYY")}`}
                    </Button>
                </ButtonGroup>
            </div>
            <div className="sm:hidden m-4 flex justify-around gap-2 flex-wrap">
                <Typography
                    onClick={() => handleDateRangeSelection("today")}
                    className="cursor-pointer hover:underline text-nowrap"
                    sx={{ color: activeFilter == "today" ? "primary" : "primary.main" }}
                >
                    Today
                </Typography>
                <Typography
                    onClick={() => handleDateRangeSelection("week")}
                    className="cursor-pointer hover:underline text-nowrap"
                    sx={{ color: activeFilter == "week" ? "primary" : "primary.main" }}
                >
                    This Week
                </Typography>
                <Typography
                    onClick={() => handleDateRangeSelection("payPeriod")}
                    className="cursor-pointer hover:underline text-nowrap"
                    sx={{ color: activeFilter == "payPeriod" ? "primary" : "primary.main" }}
                >
                    This Pay Period
                </Typography>
                <Typography
                    onClick={() => handleDateRangeSelection("lastPayPeriod")}
                    className="cursor-pointer hover:underline text-nowrap"
                    sx={{ color: activeFilter == "lastPayPeriod" ? "primary" : "primary.main" }}
                >
                    Last Pay Period
                </Typography>
                <Typography
                    onClick={() => handleDateRangeSelection("month")}
                    className="cursor-pointer hover:underline text-nowrap"
                    sx={{ color: activeFilter == "month" ? "primary" : "primary.main" }}
                >
                    This Month
                </Typography>
                <Typography
                    onClick={() => setShowDatePicker(true)}
                    className="cursor-pointer hover:underline text-nowrap"
                    sx={{ color: activeFilter == "custom" ? "primary" : "primary.main" }}
                >
                    {!(customStart && customEnd)
                        ? "Custom"
                        : `${customStart.format("M/D/YYYY")} - ${customEnd.format("M/D/YYYY")}`}
                </Typography>
            </div>
            <Paper className="m-2 md:m-8">
                <DataGrid
                    rows={filteredRows}
                    columns={columns}
                    editMode="row"
                    processRowUpdate={processShiftRowUpdate}
                    onProcessRowUpdateError={handleProcessRowUpdateError}
                    initialState={{
                        sorting: {
                            sortModel: [{ field: "start", sort: "asc" }],
                        },
                    }}
                />
            </Paper>

            <Paper className="m-2 md:m-8 p-4 border border-gray-300 shadow shadow-gray-300 dark:border-white/30 dark:shadow-none">
                <div className="font-bold mb-3">Totals</div>

                <div className="flex flex-wrap gap-6">
                    <div>
                        <div className="text-sm text-gray-500">Store Hours</div>
                        <div>{totals.storeHrs.toFixed(2)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Road Hours</div>
                        <div>{totals.roadHrs.toFixed(2)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Miles</div>
                        <div>{totals.miles.toFixed(1)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">In-Store Pay</div>
                        <div>{currencyFormatter.format(totals.driverInStorePay)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">On-Road Pay</div>
                        <div>{currencyFormatter.format(totals.onRoadPay)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Mileage Pay</div>
                        <div>{currencyFormatter.format(totals.mileage)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Cash Tips</div>
                        <div>{currencyFormatter.format(totals.cashTips)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">CC Tips</div>
                        <div>{currencyFormatter.format(totals.ccTips)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Total Hours</div>
                        <div>{totals.totalHours.toFixed(2)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Gross Pay</div>
                        <div>{currencyFormatter.format(totals.grossPay)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Total Tips</div>
                        <div>{currencyFormatter.format(totals.totalTips)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Mileage Cost</div>
                        <div>{currencyFormatter.format(totals.mileageCost)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Net Earnings</div>
                        <div>{currencyFormatter.format(totals.netEarnings)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Earnings/Hour</div>
                        <div>{currencyFormatter.format(totals.earningsPerHour)}</div>
                    </div>

                    <div>
                        <div className="text-sm text-gray-500">Average Rating</div>
                        <div>{totals.averageRating?.toFixed(2)}</div>
                    </div>

                    {activeFilter === "today" && (
                        <div>
                            <div className="text-sm text-gray-500">Instant Pay</div>
                            <div>{currencyFormatter.format(totals.ccTips + totals.mileage)}</div>
                        </div>
                    )}
                </div>
            </Paper>
            <Dialog open={showDatePicker} onClose={() => setShowDatePicker(false)}>
                <DialogTitle>Custom Date Range</DialogTitle>
                <DialogContent>
                    <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <div className="flex gap-2 p-2">
                            <DatePicker
                                label="Start"
                                value={customStart}
                                onChange={(newValue) => setCustomStart(newValue)}
                            />
                            <DatePicker label="End" value={customEnd} onChange={(newValue) => setCustomEnd(newValue)} />
                        </div>
                    </LocalizationProvider>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => handleDateRangeSelection("custom")}>Done</Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={showCalculateDialog}
                onClose={() => {
                    if (!calculating) {
                        setShowCalculateDialog(false);
                        setSelectedShift(null);
                    }
                }}
            >
                <DialogTitle>Calculate Shift</DialogTitle>

                <DialogContent>
                    <form
                        onSubmit={handleCalculateShift}
                        id="calculate-shift-form"
                        className="flex flex-col gap-2 pt-2"
                    >
                        <TextField
                            name="storeHrs"
                            label="Store Hours"
                            type="number"
                            defaultValue={selectedShift?.storeHrs ?? ""}
                            slotProps={{
                                htmlInput: {
                                    step: "0.01",
                                    min: 0,
                                },
                            }}
                        />

                        <TextField
                            name="roadHrs"
                            label="Road Hours"
                            type="number"
                            defaultValue={selectedShift?.roadHrs ?? ""}
                            slotProps={{
                                htmlInput: {
                                    step: "0.01",
                                    min: 0,
                                },
                            }}
                        />

                        <TextField
                            name="miles"
                            label="Miles"
                            type="number"
                            defaultValue={selectedShift?.miles ?? ""}
                            slotProps={{
                                htmlInput: {
                                    step: "0.01",
                                    min: 0,
                                },
                            }}
                        />
                    </form>
                </DialogContent>

                <DialogActions>
                    <Button
                        onClick={() => {
                            setShowCalculateDialog(false);
                            setSelectedShift(null);
                        }}
                        disabled={calculating}
                    >
                        Cancel
                    </Button>

                    <Button type="submit" form="calculate-shift-form" disabled={calculating}>
                        {calculating ? "Calculating..." : "Calculate"}
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
