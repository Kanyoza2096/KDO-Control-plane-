import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { useStore } from '../../store/useStore';
import { PDFMergerHeader } from './PDFMergerHeader';
import { PDFMergerStats } from './PDFMergerStats';
import { PDFDropzone } from './PDFDropzone';
import { PDFDocumentStack } from './PDFDocumentStack';
import { PDFMergeControls } from './PDFMergeControls';
import { DocumentFile } from './types';

export function PDFMergerPage() {
  const { showToast } = useStore();
  const [files, setFiles] = useState<DocumentFile[]>([]);

  const [merging, setMerging] = useState(false);
  const [mergedSuccess, setMergedSuccess] = useState(false);

  const toggleSelect = (id: string) => {
    setFiles(files.map(f => f.id === id ? { ...f, selected: !f.selected } : f));
  };

  const removeFile = (id: string) => {
    setFiles(files.filter(f => f.id !== id));
    showToast('Document removed from merge list');
  };

  const handleMerge = () => {
    const selectedCount = files.filter(f => f.selected).length;
    if (selectedCount < 2) {
      showToast('Please select at least 2 documents to merge.');
      return;
    }
    setMerging(true);
    setMergedSuccess(false);
    setTimeout(() => {
      setMerging(false);
      setMergedSuccess(true);
      showToast(`Merged ${selectedCount} PDF files into unified package!`);
    }, 1200);
  };

  return (
    <PageContainer>
      <PDFMergerHeader />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <PDFMergerStats />
      </div>

      <BentoGrid>
        <BentoItem span="hero">
          <div className="space-y-4">
            <PDFDropzone />
            <PDFDocumentStack
              files={files}
              onToggleSelect={toggleSelect}
              onRemove={removeFile}
            />
          </div>
        </BentoItem>

        <BentoItem span="tall-3">
          <PDFMergeControls
            selectedCount={files.filter(f => f.selected).length}
            merging={merging}
            mergedSuccess={mergedSuccess}
            onMerge={handleMerge}
          />
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
