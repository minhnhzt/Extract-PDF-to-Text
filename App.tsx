
import React, { useState, useCallback, useMemo } from 'react';
import { ExtractedData, ProcessingStatus } from './types';
import { extractDataFromImages } from './services/geminiService';

declare const pdfjsLib: any;

// --- Helper Icon Components (defined outside main component) ---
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
}
const ResultCard: React.FC<ResultCardProps> = ({ data }) => {
    const [isOpen, setIsOpen] = useState(true);
    const tagColor = data.documentType === 'Import' ? 'bg-sky-100 text-sky-800' : data.documentType === 'Export' ? 'bg-teal-100 text-teal-800' : 'bg-gray-100 text-gray-800';
    return (
        <div className="mb-4 overflow-hidden border border-gray-200 rounded-lg shadow-sm">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex items-center justify-between p-4 text-left bg-gray-50 hover:bg-gray-100 focus:outline-none">
                <div className="flex items-center">
                    <span className={`inline-block px-3 py-1 text-sm font-semibold rounded-full mr-4 ${tagColor}`}>
                        {data.documentType}
                    </span>
                    <span className="font-medium text-gray-800">{data.fileName}</span>
                </div>
                <svg className={`w-5 h-5 text-gray-500 transform transition-transform ${isOpen ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
            </button>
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
        
        const allResults: ExtractedData[] = [];

        for (const file of files) {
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
                // Stop processing on first error to avoid multiple API charges for a failed batch
                break; 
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
    }

    const fileList = useMemo(() => (
        <div className="w-full max-w-3xl mx-auto mt-6 space-y-3">
            {files.map(file => {
                const status = processingStatus[file.name];
                return (
                    // FIX: Moved the error message display inside the map loop and wrapped each file
                    // item in a div to ensure `status` and `file` are in scope and to correctly
                    // associate the error message with its file.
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
                <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
                    <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Customs Document AI Extractor</h1>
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
                                {fileList}
                                <div className="text-center mt-8">
                                    <button
                                        onClick={processFiles}
                                        disabled={isLoading}
                                        className="inline-flex items-center justify-center px-8 py-3 text-base font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {isLoading && <Spinner className="w-5 h-5 mr-3 -ml-1 animate-spin" />}
                                        {isLoading ? 'Processing...' : `Process ${files.length} Document(s)`}
                                    </button>
                                </div>
                            </>
                        )}
                    </>
                ) : (
                    <div className="max-w-5xl mx-auto">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-semibold">Extraction Results</h2>
                            <button onClick={resetState} className="px-4 py-2 text-sm font-medium text-blue-600 bg-blue-100 rounded-md hover:bg-blue-200">
                                Start Over
                            </button>
                        </div>
                        {extractedData.map(data => (
                            <ResultCard key={data.fileName} data={data} />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default App;
