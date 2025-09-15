import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { ExtractedData, ProcessingStatus } from './types';
import { extractDataFromImages } from './services/geminiService';
import { initGapiClient, initGisClient, handleSignIn, handleSignOut, createSpreadsheetWithData } from './services/googleSheetsService';

declare const pdfjsLib: any;
declare const gapi: any;

// --- Helper Icon Components ---
const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M3 17.25V21h18v-3.75M3 12.75h18" />
    </svg>
);
const FileIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
);
const Spinner: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);
const CheckCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);
const ExclamationCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
);
const GoogleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
);
const SheetIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
);

// --- File Upload Component ---
interface FileUploadProps {
    onFilesSelected: (files: File[]) => void;
    disabled: boolean;
}
const FileUpload: React.FC<FileUploadProps> = ({ onFilesSelected, disabled }) => {
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            onFilesSelected(Array.from(event.target.files));
        }
    };

    return (
        <div className="w-full max-w-3xl mx-auto">
            <label htmlFor="file-upload" className={`relative block w-full p-8 text-center border-2 border-dashed rounded-lg cursor-pointer ${disabled ? 'bg-gray-100 border-gray-300' : 'border-blue-400 hover:border-blue-500 bg-blue-50'}`}>
                <div className="flex flex-col items-center justify-center">
                    <UploadIcon className="w-12 h-12 text-blue-500" />
                    <span className="mt-4 text-lg font-semibold text-gray-700">Click to upload or drag and drop</span>
                    <span className="mt-1 text-sm text-gray-500">PDF documents only</span>
                </div>
                <input id="file-upload" name="file-upload" type="file" multiple accept="application/pdf" className="sr-only" onChange={handleFileChange} disabled={disabled} />
            </label>
        </div>
    );
};

// --- Result Card Component ---
interface ResultCardProps {
    data: ExtractedData;
    isSelected: boolean;
    onSelectionChange: (fileName: string, isSelected: boolean) => void;
}
const ResultCard: React.FC<ResultCardProps> = ({ data, isSelected, onSelectionChange }) => {
    const [isOpen, setIsOpen] = useState(true);
    const tagColor = data.documentType === 'Import' ? 'bg-sky-100 text-sky-800' : data.documentType === 'Export' ? 'bg-teal-100 text-teal-800' : 'bg-gray-100 text-gray-800';
    return (
        <div className="mb-4 overflow-hidden border border-gray-200 rounded-lg shadow-sm">
            <div className="flex items-center justify-between p-4 text-left bg-gray-50 hover:bg-gray-100">
                <div className="flex items-center flex-grow min-w-0">
                    <input
                        type="checkbox"
                        className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-4 cursor-pointer"
                        checked={isSelected}
                        onChange={(e) => onSelectionChange(data.fileName, e.target.checked)}
                        aria-label={`Select file ${data.fileName}`}
                    />
                    <div className="flex items-center min-w-0" onClick={() => setIsOpen(!isOpen)} style={{cursor: 'pointer'}}>
                        <span className={`inline-block px-3 py-1 text-sm font-semibold rounded-full mr-4 ${tagColor}`}>
                            {data.documentType}
                        </span>
                        <span className="font-medium text-gray-800 truncate">{data.fileName}</span>
                    </div>
                </div>
                <button onClick={() => setIsOpen(!isOpen)} className="ml-4 p-1 rounded-full hover:bg-gray-200 flex-shrink-0" aria-expanded={isOpen} aria-label="Toggle details">
                    <svg className={`w-5 h-5 text-gray-500 transform transition-transform ${isOpen ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                </button>
            </div>
            {isOpen && (
                <div className="p-4 bg-white border-t border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                        {data.fields.map((field, index) => (
                            <div key={index} className="py-2 border-b border-gray-100">
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{field.key}</p>
                                <p className="text-sm text-gray-800 mt-1">{field.value || '-'}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Main App Component ---
function App() {
    const [files, setFiles] = useState<File[]>([]);
    const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>({});
    const [extractedData, setExtractedData] = useState<ExtractedData[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [globalError, setGlobalError] = useState<string | null>(null);

    // Progress bar state
    const [progress, setProgress] = useState(0);
    const [processingFileCount, setProcessingFileCount] = useState(0);

    // Google Auth state
    const [gapiReady, setGapiReady] = useState(false);
    const [gisReady, setGisReady] = useState(false);
    const [isSignedIn, setIsSignedIn] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [exportSuccessUrl, setExportSuccessUrl] = useState<string | null>(null);
    const [exportError, setExportError] = useState<string | null>(null);
    
    // Export selection state
    const [selectedFilesForExport, setSelectedFilesForExport] = useState<string[]>([]);

    useEffect(() => {
        const scriptGapi = document.querySelector('script[src="https://apis.google.com/js/api.js"]');
        scriptGapi?.addEventListener('load', () => initGapiClient(() => setGapiReady(true)));

        const scriptGis = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
        scriptGis?.addEventListener('load', () => initGisClient(() => setGisReady(true)));
    }, []);

    // Auto-select all results when they are first generated
    useEffect(() => {
        if (extractedData.length > 0) {
            setSelectedFilesForExport(extractedData.map(d => d.fileName));
        }
    }, [extractedData]);

    const handleAuthClick = () => {
        if(isSignedIn) {
            handleSignOut(() => setIsSignedIn(false));
        } else {
            handleSignIn((tokenResponse: any) => {
                gapi.client.setToken(tokenResponse);
                setIsSignedIn(true);
            });
        }
    };
    
    const handleExport = async () => {
        setIsExporting(true);
        setExportError(null);
        setExportSuccessUrl(null);

        const dataToExport = extractedData.filter(d => selectedFilesForExport.includes(d.fileName));

        if (dataToExport.length === 0) {
            setExportError("Please select at least one document to export.");
            setIsExporting(false);
            return;
        }

        try {
            const url = await createSpreadsheetWithData(dataToExport);
            setExportSuccessUrl(url);
        } catch (error: any) {
            setExportError(error.message || 'An unknown error occurred during export.');
        } finally {
            setIsExporting(false);
        }
    };

    const handleFilesSelected = (selectedFiles: File[]) => {
        setFiles(selectedFiles);
        const initialStatus: ProcessingStatus = {};
        selectedFiles.forEach(file => {
            initialStatus[file.name] = { status: 'pending' };
        });
        setProcessingStatus(initialStatus);
        setExtractedData([]);
        setGlobalError(null);
    };
    
    const processFiles = useCallback(async () => {
        if (files.length === 0) return;

        setIsLoading(true);
        setGlobalError(null);
        setProgress(0);
        setProcessingFileCount(0);
        
        const allResults: ExtractedData[] = [];

        for (const [index, file] of files.entries()) {
            setProcessingStatus(prev => ({ ...prev, [file.name]: { status: 'processing' } }));
            try {
                const fileBuffer = await file.arrayBuffer();
                const typedArray = new Uint8Array(fileBuffer);
                const pdf = await pdfjsLib.getDocument(typedArray).promise;
                const numPages = pdf.numPages;
                const base64Pages: string[] = [];

                for (let i = 1; i <= numPages; i++) {
                    const page = await pdf.getPage(i);
                    const viewport = page.getViewport({ scale: 1.5 });
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d');
                    if (!context) throw new Error('Could not get canvas context');
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;

                    await page.render({ canvasContext: context, viewport }).promise;
                    base64Pages.push(canvas.toDataURL('image/png').split(',')[1]);
                }

                const result = await extractDataFromImages(base64Pages);
                const newData: ExtractedData = {
                    fileName: file.name,
                    documentType: result.documentType,
                    fields: result.fields,
                };
                allResults.push(newData);
                setProcessingStatus(prev => ({ ...prev, [file.name]: { status: 'success' } }));
            } catch (error: any) {
                const errorMessage = error.message || 'An unknown error occurred';
                setProcessingStatus(prev => ({ ...prev, [file.name]: { status: 'error', message: errorMessage } }));
                setGlobalError(`An error occurred while processing ${file.name}. Please try again.`);
                break; 
            } finally {
                const processedCount = index + 1;
                setProcessingFileCount(processedCount);
                setProgress((processedCount / files.length) * 100);
            }
        }
        
        setExtractedData(allResults);
        setIsLoading(false);

    }, [files]);
    
    const resetState = () => {
        setFiles([]);
        setProcessingStatus({});
        setExtractedData([]);
        setIsLoading(false);
        setGlobalError(null);
        setProgress(0);
        setProcessingFileCount(0);
        setExportError(null);
        setExportSuccessUrl(null);
        setSelectedFilesForExport([]);
    }

    const handleSelectionChange = (fileName: string, isSelected: boolean) => {
        setSelectedFilesForExport(prev => {
            if (isSelected) {
                return [...prev, fileName];
            } else {
                return prev.filter(name => name !== fileName);
            }
        });
    };

    const handleSelectAllChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedFilesForExport(extractedData.map(d => d.fileName));
        } else {
            setSelectedFilesForExport([]);
        }
    };

    const fileList = useMemo(() => (
        <div className="w-full max-w-3xl mx-auto mt-6 space-y-3">
            {files.map(file => {
                const status = processingStatus[file.name];
                return (
                    <div key={file.name}>
                        <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                            <div className="flex items-center min-w-0">
                                <FileIcon className="w-6 h-6 text-gray-500 flex-shrink-0"/>
                                <p className="ml-3 text-sm font-medium text-gray-700 truncate">{file.name}</p>
                            </div>
                            <div className="flex items-center ml-4">
                                {status?.status === 'pending' && <span className="text-xs text-gray-500">Pending...</span>}
                                {status?.status === 'processing' && <Spinner className="w-5 h-5 text-blue-500 animate-spin" />}
                                {status?.status === 'success' && <CheckCircleIcon className="w-6 h-6 text-green-500" />}
                                {status?.status === 'error' && <ExclamationCircleIcon className="w-6 h-6 text-red-500" />}
                            </div>
                        </div>
                        {status?.status === 'error' && <p className="text-xs text-red-600 mt-1">{status?.message}</p>}
                    </div>
                );
            })}
        </div>
    ), [files, processingStatus]);

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-gray-800">
            <header className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Customs Document AI Extractor</h1>
                    {gapiReady && gisReady && (
                        <button onClick={handleAuthClick} className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50">
                           <GoogleIcon className="w-5 h-5 mr-2 -ml-1" />
                           {isSignedIn ? 'Sign Out' : 'Sign in with Google'}
                        </button>
                    )}
                </div>
            </header>
            <main className="py-10 px-4 sm:px-6 lg:px-8">
                {globalError && (
                    <div className="max-w-3xl mx-auto mb-6 p-4 bg-red-100 border border-red-300 text-red-800 rounded-lg">
                        {globalError}
                    </div>
                )}
                
                {extractedData.length === 0 ? (
                    <>
                        <FileUpload onFilesSelected={handleFilesSelected} disabled={isLoading} />
                        {files.length > 0 && (
                            <>
                                {isLoading && (
                                    <div className="w-full max-w-3xl mx-auto mt-8">
                                        <div className="mb-2 text-center text-sm font-medium text-gray-600">
                                            Processing... {processingFileCount} of {files.length} files
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2.5" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                                            <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-in-out" style={{ width: `${progress}%` }}></div>
                                        </div>
                                    </div>
                                )}
                                {fileList}
                                <div className="text-center mt-8">
                                    <button
                                        onClick={processFiles}
                                        disabled={isLoading}
                                        className="inline-flex items-center justify-center px-8 py-3 text-base font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {isLoading && <Spinner className="w-5 h-5 mr-3 -ml-1 animate-spin" />}
                                        {isLoading ? `Processing... (${Math.round(progress)}%)` : `Process ${files.length} Document(s)`}
                                    </button>
                                </div>
                            </>
                        )}
                    </>
                ) : (
                    <div className="max-w-5xl mx-auto">
                        <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
                            <h2 className="text-xl font-semibold">Extraction Results</h2>
                            <div className="flex items-center space-x-2">
                                {isSignedIn && (
                                    <button onClick={handleExport} disabled={isExporting || selectedFilesForExport.length === 0} className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-green-700 bg-green-100 rounded-md hover:bg-green-200 disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed">
                                        {isExporting ? <Spinner className="w-5 h-5 mr-2 -ml-1 animate-spin" /> : <SheetIcon className="w-5 h-5 mr-2 -ml-1" />}
                                        {isExporting ? 'Exporting...' : `Export ${selectedFilesForExport.length} Document(s)`}
                                    </button>
                                )}
                                <button onClick={resetState} className="px-4 py-2 text-sm font-medium text-blue-600 bg-blue-100 rounded-md hover:bg-blue-200">
                                    Start Over
                                </button>
                            </div>
                        </div>
                        {exportError && (
                            <div className="mb-4 p-4 bg-red-100 border border-red-300 text-red-800 rounded-lg">
                                <strong>Export Failed:</strong> {exportError}
                            </div>
                        )}
                        {exportSuccessUrl && (
                            <div className="mb-4 p-4 bg-green-100 border border-green-300 text-green-800 rounded-lg">
                                <strong>Success!</strong> Your data has been exported. 
                                <a href={exportSuccessUrl} target="_blank" rel="noopener noreferrer" className="ml-2 font-semibold underline hover:text-green-900">
                                    Open Google Sheet
                                </a>
                            </div>
                        )}
                        <div className="flex items-center p-3 mb-4 bg-white border border-gray-200 rounded-lg">
                            <input
                                id="select-all"
                                type="checkbox"
                                className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-4 cursor-pointer"
                                checked={extractedData.length > 0 && selectedFilesForExport.length === extractedData.length}
                                onChange={handleSelectAllChange}
                                disabled={extractedData.length === 0}
                            />
                            <label htmlFor="select-all" className="text-sm font-medium text-gray-700 cursor-pointer">
                                Select All ({selectedFilesForExport.length} / {extractedData.length} selected)
                            </label>
                        </div>
                        {extractedData.map(data => (
                            <ResultCard 
                                key={data.fileName} 
                                data={data} 
                                isSelected={selectedFilesForExport.includes(data.fileName)}
                                onSelectionChange={handleSelectionChange}
                            />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default App;