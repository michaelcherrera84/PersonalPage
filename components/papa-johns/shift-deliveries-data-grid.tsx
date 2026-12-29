"use client";

import { Delivery } from "@/db/schema";
import { deleteDeliveryAction, updateDeliveryAction } from "@/lib/actions/papa-johns/delivery-actions";
import { Button, Paper } from "@mui/material";
import { DataGrid, GridActionsCellItem, GridColDef, GridDeleteIcon } from "@mui/x-data-grid";
import { useCallback, useState } from "react";

type EditableDelivery = Omit<Delivery, "cashTip" | "ccTip" | "rating" | "address" | "cashPayment"> & {
    cashTip: number | string | null;
    ccTip: number | string | null;
    rating: number | string | null;
    address: string | null;
    cashPayment: number | string | null;
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
});

const timeFormatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Chicago",
});

/** Renders editable delivery records for the selected shift. */
export default function ShiftDeliveriesDataGrid({ rows }: { rows: Delivery[] }) {
    const columns: GridColDef[] = [
        {
            field: "dateTime",
            headerName: "Time",
            headerAlign: "center",
            valueFormatter: (value) => timeFormatter.format(value),
        },
        {
            field: "cashTip",
            headerName: "Cash Tip",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "ccTip",
            headerName: "CC Tip",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "rating",
            headerName: "Rating",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
        },
        {
            field: "address",
            headerName: "Address",
            headerAlign: "center",
            type: "string",
            width: 250,
            editable: true,
            align: "left",
        },
        {
            field: "cashPayment",
            headerName: "Cash Payment",
            headerAlign: "center",
            type: "number",
            width: 130,
            editable: true,
            align: "right",
            valueFormatter: (value) => (value == null ? "" : currencyFormatter.format(value)),
        },
        {
            field: "actions",
            type: "actions",
            headerName: "",
            width: 100,
            getActions: (params) => [
                <GridActionsCellItem
                    key="delete"
                    icon={<GridDeleteIcon />}
                    label="Delete"
                    disabled={updating}
                    onClick={() => handleDelete(params.id as number)}
                />,
            ],
        },
    ];

    const [allRows, setAllRows] = useState(rows);
    const [updating, setUpdating] = useState(false);

    /** Converts editable grid values to finite numbers, mapping blanks to null. */
    function toNumberOrNull(value: unknown): number | null {
        if (value === "" || value === null || value === undefined) {
            return null;
        }

        const number = Number(value);

        return Number.isFinite(number) ? number : null;
    }

    /** Normalizes and saves an edited delivery, then updates the local grid data. */
    async function processDeliveryUpdate(updatedRow: EditableDelivery) {
        setUpdating(true);

        const parsedRow: Delivery = {
            ...updatedRow,
            cashTip: toNumberOrNull(updatedRow.cashTip),
            ccTip: toNumberOrNull(updatedRow.ccTip),
            rating: toNumberOrNull(updatedRow.rating),
            address: updatedRow.address,
            cashPayment: toNumberOrNull(updatedRow.cashPayment),
        };

        const response = await updateDeliveryAction(parsedRow);

        if (!response.success) {
            throw new Error(response.message);
        }

        setAllRows((currentRows) => currentRows.map((row) => (row.id === parsedRow.id ? parsedRow : row)));

        setUpdating(false);

        return parsedRow;
    }

    /** Logs and displays errors raised while saving an edited delivery. */
    function handleProcessRowUpdateError(error: Error) {
        console.error("Failed to update delivery:", error);
        alert(error.message);
    }

    /** Deletes the selected delivery. */
    const handleDelete = useCallback(async (deliveryId: number) => {
        if (!confirm("Are you sure you want to delete this delivery?")) {
            return;
        }

        setUpdating(true);

        try {
            const response = await deleteDeliveryAction(deliveryId);

            if (!response.success) {
                throw new Error(response.message);
            }

            setAllRows((currentRows) => currentRows.filter((row) => row.id !== deliveryId));
        } catch (error) {
            console.error("Failed to delete delivery:", error);
            alert(error instanceof Error ? error.message : "Failed to delete delivery.");
        } finally {
            setUpdating(false);
        }
    }, []);

    return (
        <div className="mt-8">
            <Button variant="contained" href="/papa-johns/current-shift" className="ml-2 md:md-8" disabled={updating}>
                Back
            </Button>
            <Paper className="m-2 md:m-8">
                <DataGrid
                    rows={allRows}
                    columns={columns}
                    editMode="row"
                    processRowUpdate={processDeliveryUpdate}
                    onProcessRowUpdateError={handleProcessRowUpdateError}
                    initialState={{
                        sorting: {
                            sortModel: [{ field: "dateTime", sort: "asc" }],
                        },
                    }}
                />
            </Paper>
        </div>
    );
}
