'use client';
import React, { useMemo, useRef, useState } from 'react';
import {
    CloseRounded,
    UploadFileRounded,
    LockRounded,
    GroupAddRounded,
    CheckCircleRounded,
    WarningAmberRounded
} from '@mui/icons-material';

const DEFAULT_PASSWORD = '123456';

// Header names we try before asking the admin to pick a column by hand.
const ROLL_HEADER_HINTS = ['enrollmentno', 'enrollment', 'enrolment', 'rollnumber', 'rollno', 'roll', 'registrationno', 'regdno'];
const NAME_HEADER_HINTS = ['studentname', 'fullname', 'name', 'student'];

const squash = (value) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const normalizeWhitespace = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const normalizeRollNumber = (value) => String(value ?? '').replace(/\s+/g, '');
const buildStudentEmail = (roll) => `${roll}@thapar.edu`.toLowerCase();
const isValidRollNumber = (roll) => /^[0-9]+$/.test(roll);

const pickColumn = (headers, hints) => {
    const squashed = headers.map(squash);
    for (const hint of hints) {
        const exact = squashed.indexOf(hint);
        if (exact !== -1) return exact;
    }
    for (const hint of hints) {
        const partial = squashed.findIndex((h) => h.includes(hint));
        if (partial !== -1) return partial;
    }
    return -1;
};

const BulkImportModal = ({ isOpen, onClose, onImported }) => {
    const fileInputRef = useRef(null);
    const [fileName, setFileName] = useState('');
    const [parsing, setParsing] = useState(false);
    const [parseError, setParseError] = useState('');
    const [sheetNames, setSheetNames] = useState([]);
    const [activeSheet, setActiveSheet] = useState('');
    const [workbook, setWorkbook] = useState(null);
    const [headers, setHeaders] = useState([]);
    const [dataRows, setDataRows] = useState([]);
    const [rollColumn, setRollColumn] = useState(-1);
    const [nameColumn, setNameColumn] = useState(-1);
    const [password, setPassword] = useState(DEFAULT_PASSWORD);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    const resetFileState = () => {
        setFileName('');
        setSheetNames([]);
        setActiveSheet('');
        setWorkbook(null);
        setHeaders([]);
        setDataRows([]);
        setRollColumn(-1);
        setNameColumn(-1);
        setParseError('');
        setResult(null);
    };

    const loadSheet = (wb, sheetName, XLSX) => {
        const sheet = wb.Sheets[sheetName];
        // header:1 keeps the header row so the admin can remap columns; raw:false
        // stops long roll numbers from arriving in scientific notation.
        const grid = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
        const nonEmpty = grid.filter((row) => row.some((cell) => normalizeWhitespace(cell) !== ''));

        if (nonEmpty.length === 0) {
            setHeaders([]);
            setDataRows([]);
            setRollColumn(-1);
            setNameColumn(-1);
            setParseError(`Sheet "${sheetName}" is empty`);
            return;
        }

        const headerRow = nonEmpty[0].map((cell) => normalizeWhitespace(cell));
        setHeaders(headerRow);
        setDataRows(nonEmpty.slice(1));
        setRollColumn(pickColumn(headerRow, ROLL_HEADER_HINTS));
        setNameColumn(pickColumn(headerRow, NAME_HEADER_HINTS));
        setParseError('');
    };

    const handleFileChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        resetFileState();
        setFileName(file.name);
        setParsing(true);

        try {
            const XLSX = await import('xlsx');
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array' });

            if (!wb.SheetNames?.length) {
                setParseError('That file has no sheets in it');
                return;
            }

            setWorkbook(wb);
            setSheetNames(wb.SheetNames);
            setActiveSheet(wb.SheetNames[0]);
            loadSheet(wb, wb.SheetNames[0], XLSX);
        } catch (error) {
            console.error('Failed to parse spreadsheet:', error);
            setParseError('Could not read that file. Upload a .xlsx, .xls or .csv export.');
        } finally {
            setParsing(false);
        }
    };

    const handleSheetChange = async (sheetName) => {
        if (!workbook) return;
        setActiveSheet(sheetName);
        const XLSX = await import('xlsx');
        loadSheet(workbook, sheetName, XLSX);
    };

    // Everything downstream (counts, preview, payload) derives from this one pass.
    const parsed = useMemo(() => {
        if (rollColumn < 0 || dataRows.length === 0) {
            return { students: [], invalid: [], duplicates: [], seenCount: 0 };
        }

        const seen = new Set();
        const students = [];
        const invalid = [];
        const duplicates = [];

        dataRows.forEach((row, index) => {
            const rowNumber = index + 2; // +1 for the header, +1 for 1-based sheet rows
            const roll = normalizeRollNumber(row[rollColumn]);
            const name = nameColumn >= 0 ? normalizeWhitespace(row[nameColumn]) : '';

            if (!isValidRollNumber(roll)) {
                invalid.push({ rowNumber, roll: normalizeWhitespace(row[rollColumn]), name });
                return;
            }
            if (seen.has(roll)) {
                duplicates.push({ rowNumber, roll, name });
                return;
            }
            seen.add(roll);
            students.push({ rowNumber, rollNumber: roll, name: name || roll });
        });

        return { students, invalid, duplicates, seenCount: seen.size };
    }, [dataRows, rollColumn, nameColumn]);

    const passwordError = password.length > 0 && password.length < 6
        ? 'Password must be at least 6 characters'
        : '';

    const canSubmit = parsed.students.length > 0 && !passwordError && !submitting && !parsing;

    const handleSubmit = async () => {
        if (!canSubmit) return;
        setSubmitting(true);
        setResult(null);
        try {
            const response = await onImported({
                students: parsed.students,
                password: password || DEFAULT_PASSWORD
            });
            setResult(response);
        } catch (error) {
            setParseError(error?.message || 'Import failed');
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        resetFileState();
        setPassword(DEFAULT_PASSWORD);
        if (fileInputRef.current) fileInputRef.current.value = '';
        onClose();
    };

    if (!isOpen) return null;

    const previewRows = parsed.students.slice(0, 8);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                            <GroupAddRounded className="text-primary-600" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900">Import Students from Excel</h3>
                            <p className="text-sm text-gray-600">
                                Emails are generated automatically as &lt;roll number&gt;@thapar.edu
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100"
                    >
                        <CloseRounded />
                    </button>
                </div>

                <div className="p-6 space-y-5">
                    {result ? (
                        /* ---------- Result view ---------- */
                        <div className="space-y-4">
                            <div className="flex items-start space-x-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                                <CheckCircleRounded className="text-green-600 mt-0.5" />
                                <div>
                                    <p className="font-medium text-green-900">{result.message}</p>
                                    <p className="text-sm text-green-800 mt-1">
                                        Every new student can sign in with the default password you set.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {[
                                    ['Rows received', result.summary?.received],
                                    ['Created', result.summary?.created],
                                    ['Already existed', result.summary?.skipped_existing],
                                    ['Duplicates in file', result.summary?.duplicates_in_file],
                                    ['Invalid rows', result.summary?.invalid]
                                ].map(([label, value]) => (
                                    <div key={label} className="border border-gray-200 rounded-lg p-3">
                                        <p className="text-xs text-gray-500">{label}</p>
                                        <p className="text-xl font-semibold text-gray-900">{value ?? 0}</p>
                                    </div>
                                ))}
                            </div>

                            {result.invalidRows?.length > 0 && (
                                <div className="border border-amber-200 bg-amber-50 rounded-lg p-4">
                                    <p className="text-sm font-medium text-amber-900 mb-2">
                                        Skipped rows (first {result.invalidRows.length})
                                    </p>
                                    <ul className="text-sm text-amber-800 space-y-1 max-h-40 overflow-y-auto">
                                        {result.invalidRows.map((row, i) => (
                                            <li key={i}>
                                                Row {row.rowNumber}: {row.reason}
                                                {row.rollNumber ? ` ("${row.rollNumber}")` : ''}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <div className="flex justify-end pt-2 border-t border-gray-200">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-lg hover:bg-primary-700"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* ---------- Upload + preview view ---------- */
                        <>
                            {/* File picker */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Spreadsheet
                                </label>
                                <div className="flex items-center gap-3">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".xlsx,.xls,.csv"
                                        onChange={handleFileChange}
                                        className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 border border-gray-300 rounded-lg"
                                    />
                                </div>
                                {fileName && (
                                    <p className="mt-1 text-sm text-gray-600">
                                        {parsing ? 'Reading ' : 'Loaded '}<span className="font-medium">{fileName}</span>
                                    </p>
                                )}
                            </div>

                            {parseError && (
                                <div className="flex items-start space-x-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                    <WarningAmberRounded className="text-red-600 mt-0.5" fontSize="small" />
                                    <p className="text-sm text-red-800">{parseError}</p>
                                </div>
                            )}

                            {sheetNames.length > 1 && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Sheet</label>
                                    <select
                                        value={activeSheet}
                                        onChange={(e) => handleSheetChange(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                    >
                                        {sheetNames.map((name) => (
                                            <option key={name} value={name}>{name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {headers.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Roll number column
                                        </label>
                                        <select
                                            value={rollColumn}
                                            onChange={(e) => setRollColumn(Number(e.target.value))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            <option value={-1}>Select a column…</option>
                                            {headers.map((header, index) => (
                                                <option key={index} value={index}>
                                                    {header || `Column ${index + 1}`}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Name column
                                        </label>
                                        <select
                                            value={nameColumn}
                                            onChange={(e) => setNameColumn(Number(e.target.value))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            <option value={-1}>No name column (use roll number)</option>
                                            {headers.map((header, index) => (
                                                <option key={index} value={index}>
                                                    {header || `Column ${index + 1}`}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            )}

                            {/* Default password */}
                            <div>
                                <label htmlFor="bulk-password" className="block text-sm font-medium text-gray-700 mb-1">
                                    Default password
                                </label>
                                <div className="relative">
                                    <LockRounded className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                    <input
                                        id="bulk-password"
                                        type="text"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                                            passwordError ? 'border-red-300' : 'border-gray-300'
                                        }`}
                                        placeholder={DEFAULT_PASSWORD}
                                    />
                                </div>
                                {passwordError
                                    ? <p className="mt-1 text-sm text-red-600">{passwordError}</p>
                                    : <p className="mt-1 text-sm text-gray-500">Applied to every student in this file.</p>}
                            </div>

                            {/* Counts + preview */}
                            {dataRows.length > 0 && rollColumn >= 0 && (
                                <div className="space-y-3">
                                    <div className="flex flex-wrap gap-2 text-sm">
                                        <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800">
                                            {parsed.students.length} ready to import
                                        </span>
                                        {parsed.duplicates.length > 0 && (
                                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                                                {parsed.duplicates.length} duplicate rows in file
                                            </span>
                                        )}
                                        {parsed.invalid.length > 0 && (
                                            <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-800">
                                                {parsed.invalid.length} rows with an invalid roll number
                                            </span>
                                        )}
                                    </div>

                                    {previewRows.length > 0 && (
                                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                                <thead className="bg-gray-50">
                                                    <tr>
                                                        <th className="px-4 py-2 text-left font-medium text-gray-600">Name</th>
                                                        <th className="px-4 py-2 text-left font-medium text-gray-600">Roll number</th>
                                                        <th className="px-4 py-2 text-left font-medium text-gray-600">Email</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-200 bg-white">
                                                    {previewRows.map((student) => (
                                                        <tr key={student.rollNumber}>
                                                            <td className="px-4 py-2 text-gray-900">{student.name}</td>
                                                            <td className="px-4 py-2 text-gray-700">{student.rollNumber}</td>
                                                            <td className="px-4 py-2 text-gray-700">
                                                                {buildStudentEmail(student.rollNumber)}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                            {parsed.students.length > previewRows.length && (
                                                <p className="px-4 py-2 text-xs text-gray-500 bg-gray-50">
                                                    Showing {previewRows.length} of {parsed.students.length} students
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Actions */}
                            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={!canSubmit}
                                    className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
                                >
                                    <UploadFileRounded className="mr-2" fontSize="small" />
                                    {submitting
                                        ? 'Importing…'
                                        : `Import ${parsed.students.length || ''} student${parsed.students.length === 1 ? '' : 's'}`}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BulkImportModal;
