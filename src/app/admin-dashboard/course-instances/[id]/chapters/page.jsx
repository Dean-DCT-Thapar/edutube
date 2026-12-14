'use client';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import frontendApi from '@/utils/frontendApiClient';
import toast from 'react-hot-toast';
import AdminLayout from '../../../../component/AdminLayout';
import PlaylistChapterOrganizer from '../../../../component/PlaylistChapterOrganizer';
import {
    AddRounded,
    EditRounded,
    DeleteRounded,
    PlayCircleOutlineRounded,
    BookRounded,
    ArrowBackRounded,
    PlaylistPlayRounded,
    DragIndicatorRounded
} from '@mui/icons-material';

export default function CourseInstanceChapters() {
    const router = useRouter();
    const params = useParams();
    const instanceId = params.id;

    const [instance, setInstance] = useState(null);
    const [chapters, setChapters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingChapter, setEditingChapter] = useState(null);
    const [showPlaylistImport, setShowPlaylistImport] = useState(false);
    const [reorderMode, setReorderMode] = useState(false);

    useEffect(() => {
        if (instanceId) {
            fetchInstanceDetails();
            fetchChapters();
        }
    }, [instanceId]);

        const fetchInstanceDetails = async () => {
            try {
                const data = await frontendApi.get(`/api/admin/course-instances/${instanceId}`);
                setInstance(data?.instance ?? null);
            } catch (error) {
                console.error('Error fetching instance:', error);
                toast.error(error?.message || 'Failed to load course instance details');
            }
    };

    const fetchChapters = async () => {
        try {
            setLoading(true);
            const data = await frontendApi.get(`/api/admin/course-instances/${instanceId}/chapters?limit=1000`);
            setChapters(data?.chapters ?? []);
        } catch (error) {
            console.error('Error fetching chapters:', error);
            toast.error(error?.message || 'Failed to load chapters');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateChapter = () => {
        setEditingChapter(null);
        setShowModal(true);
    };

    const handleEditChapter = (chapter) => {
        setEditingChapter(chapter);
        setShowModal(true);
    };

    const handleDeleteChapter = async (chapterId) => {
        if (!confirm('Are you sure you want to delete this chapter? This will also delete all lectures in this chapter.')) {
            return;
        }

        try {
            await frontendApi.delete(`/api/admin/chapters/${chapterId}`);
            toast.success('Chapter deleted successfully');
            fetchChapters();
        } catch (error) {
            console.error('Error deleting chapter:', error);
            toast.error(error?.message || 'Failed to delete chapter');
        }
    };

    const handleSubmitChapter = async (formData) => {
        try {
            const data = {
                ...formData,
                course_instance_id: parseInt(instanceId)
            };

            if (editingChapter) {
                await frontendApi.put(`/api/admin/chapters/${editingChapter.id}`, data);
                toast.success('Chapter updated successfully');
            } else {
                await frontendApi.post(`/api/admin/chapters`, data);
                toast.success('Chapter created successfully');
            }
            
            setShowModal(false);
            fetchChapters();
        } catch (error) {
            console.error('Error saving chapter:', error);
            toast.error(error?.message || 'Failed to save chapter');
        }
    };

    // Drag and Drop functions for reordering chapters
    const [draggedChapter, setDraggedChapter] = useState(null);
    const [dragOverIndex, setDragOverIndex] = useState(null);

    const handleDragStart = (e, chapter, index) => {
        if (!reorderMode) {
            e.preventDefault();
            return;
        }
        setDraggedChapter({ chapter, index });
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e, index) => {
        if (!reorderMode) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setDragOverIndex(index);
    };

    const handleDragLeave = () => {
        if (!reorderMode) return;
        setDragOverIndex(null);
    };

    const handleDrop = async (e, dropIndex) => {
        e.preventDefault();
        setDragOverIndex(null);

        if (!reorderMode) {
            return;
        }

        if (!draggedChapter || draggedChapter.index === dropIndex) {
            setDraggedChapter(null);
            return;
        }

        const reorderedChapters = [...chapters];
        const [draggedItem] = reorderedChapters.splice(draggedChapter.index, 1);
        reorderedChapters.splice(dropIndex, 0, draggedItem);

        // Update chapter numbers based on new order
        const updatedChapters = reorderedChapters.map((chapter, index) => ({
            ...chapter,
            number: index + 1
        }));

        // Optimistically update the UI
        setChapters(updatedChapters);

        try {
            // Send reorder request to backend
            await frontendApi.put(`/api/admin/chapters/reorder`, {
                courseInstanceId: instanceId,
                chapterOrders: updatedChapters.map(chapter => ({
                    id: chapter.id,
                    number: chapter.number
                }))
            });

            toast.success('Chapters reordered successfully');
        } catch (error) {
            console.error('Error reordering chapters:', error);
            toast.error(error?.message || 'Failed to reorder chapters');
            // Revert changes on error
            fetchChapters();
        }

        setDraggedChapter(null);
    };

    const handleCardOpen = (chapterId) => {
        if (reorderMode) return;
        router.push(`/admin-dashboard/course-instances/${instanceId}/lectures?chapterId=${chapterId}`);
    };

    if (loading) {
        return (
            <AdminLayout title="Course Chapters">
                <div className="animate-pulse space-y-6">
                    <div className="bg-gray-200 h-8 w-64 rounded"></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="bg-gray-200 h-32 rounded-lg"></div>
                        ))}
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout title="Course Chapters">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <button
                            onClick={() => router.push("/admin-dashboard/course-templates")}
                            className="flex items-center text-gray-600 hover:text-gray-800 mb-2"
                        >
                            <ArrowBackRounded className="mr-1" />
                            Back to Course Instances
                        </button>
                        <h1 className="text-2xl font-bold text-gray-900">
                            Manage Chapters
                        </h1>
                        {instance && (
                            <p className="text-gray-600">
                                {instance.course_template?.course_code} - {instance.course_template?.name}
                                {instance.instance_name && ` (${instance.instance_name})`}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={() => {
                                setReorderMode(prev => !prev);
                                setDraggedChapter(null);
                                setDragOverIndex(null);
                            }}
                            className={`flex items-center px-4 py-2 rounded-lg ${
                                reorderMode
                                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                        >
                            <DragIndicatorRounded className="mr-2" />
                            {reorderMode ? 'Done Reordering' : 'Reorder Chapters'}
                        </button>
                        <button
                            onClick={() => setShowPlaylistImport(true)}
                            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                            <PlaylistPlayRounded className="mr-2" />
                            Import Playlist
                        </button>
                        <button
                            onClick={handleCreateChapter}
                            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                        >
                            <AddRounded className="mr-2" />
                            Add Chapter
                        </button>
                    </div>
                </div>

                {/* Chapters Grid */}
                {chapters.length > 0 ? (
                    <div className="space-y-4">
                        {reorderMode && (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                <div className="flex items-center">
                                    <DragIndicatorRounded className="text-blue-600 mr-2" />
                                    <p className="text-sm text-blue-800">
                                        <strong>Reorder mode:</strong> Drag and drop chapters to reorder them. Chapter numbers update automatically.
                                    </p>
                                </div>
                            </div>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {chapters.map((chapter, index) => (
                            <div 
                                key={chapter.id} 
                                className={`bg-white rounded-lg border border-gray-200 p-6 hover:shadow-lg transition-all ${
                                    reorderMode ? 'cursor-move' : 'cursor-pointer'
                                } ${
                                    dragOverIndex === index ? 'border-primary-500 bg-primary-50' : ''
                                }`}
                                role="button"
                                tabIndex={0}
                                onClick={() => handleCardOpen(chapter.id)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        handleCardOpen(chapter.id);
                                    }
                                }}
                                draggable={reorderMode}
                                onDragStart={(e) => handleDragStart(e, chapter, index)}
                                onDragOver={(e) => handleDragOver(e, index)}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, index)}
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex items-center">
                                        {reorderMode && (
                                            <DragIndicatorRounded className="text-gray-400 cursor-grab active:cursor-grabbing mr-2" />
                                        )}
                                        <BookRounded className="text-primary-600 mr-2" />
                                        <span className="text-sm font-medium text-gray-500">
                                            Chapter {chapter.number}
                                        </span>
                                    </div>
                                    <div className="flex space-x-2">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleEditChapter(chapter);
                                            }}
                                            className="text-gray-400 hover:text-blue-600"
                                        >
                                            <EditRounded style={{ fontSize: '18px' }} />
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteChapter(chapter.id);
                                            }}
                                            className="text-gray-400 hover:text-red-600"
                                        >
                                            <DeleteRounded style={{ fontSize: '18px' }} />
                                        </button>
                                    </div>
                                </div>

                                <h3 className="font-semibold text-lg text-gray-900 mb-2">
                                    {chapter.name}
                                </h3>
                                
                                {chapter.description && (
                                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                                        {chapter.description}
                                    </p>
                                )}

                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-500">
                                        {chapter._count?.lectures || 0} lectures
                                    </span>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            router.push(`/admin-dashboard/course-instances/${instanceId}/lectures?chapterId=${chapter.id}`);
                                        }}
                                        className="flex items-center text-primary-600 hover:text-primary-700 text-sm font-medium"
                                    >
                                        <PlayCircleOutlineRounded className="mr-1" style={{ fontSize: '16px' }} />
                                        Manage Lectures
                                    </button>
                                </div>
                            </div>
                        ))}
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <BookRounded className="mx-auto text-gray-400 mb-4" style={{ fontSize: '48px' }} />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No chapters yet</h3>
                        <p className="text-gray-600 mb-6">
                            Start organizing your course content by importing a YouTube playlist or creating chapters manually.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <button
                                onClick={() => setShowPlaylistImport(true)}
                                className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
                            >
                                <PlaylistPlayRounded className="mr-2" />
                                Import from YouTube Playlist
                            </button>
                            <button
                                onClick={handleCreateChapter}
                                className="flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                            >
                                <AddRounded className="mr-2" />
                                Create First Chapter
                            </button>
                        </div>
                    </div>
                )}

                {/* Chapter Modal */}
                {showModal && (
                    <ChapterModal
                        chapter={editingChapter}
                        isOpen={showModal}
                        onClose={() => setShowModal(false)}
                        onSubmit={handleSubmitChapter}
                    />
                )}

                {/* Playlist Import Modal */}
                {showPlaylistImport && (
                    <PlaylistChapterOrganizer
                        courseInstanceId={instanceId}
                        onClose={() => setShowPlaylistImport(false)}
                        onImportComplete={() => {
                            setShowPlaylistImport(false);
                            fetchChapters();
                        }}
                    />
                )}
            </div>
        </AdminLayout>
    );
}

// Chapter Modal Component
const ChapterModal = ({ chapter, isOpen, onClose, onSubmit }) => {
    const [formData, setFormData] = useState({
        name: '',
        description: ''
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (chapter) {
            setFormData({
                name: chapter.name || '',
                description: chapter.description || ''
            });
        } else {
            setFormData({
                name: '',
                description: ''
            });
        }
        setErrors({});
    }, [chapter, isOpen]);

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = 'Chapter name is required';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) return;

        setLoading(true);
        try {
            await onSubmit(formData);
        } catch (error) {
            console.error('Error submitting form:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
                <h3 className="text-lg font-semibold mb-4">
                    {chapter ? 'Edit Chapter' : 'Create New Chapter'}
                </h3>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                            Chapter Name
                        </label>
                        <input
                            type="text"
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                                errors.name ? 'border-red-300' : 'border-gray-300'
                            }`}
                            placeholder="Introduction to Programming"
                        />
                        {errors.name && (
                            <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                            Description (Optional)
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="3"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            placeholder="Brief description of what this chapter covers..."
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                        >
                            {loading ? 'Saving...' : (chapter ? 'Update' : 'Create')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
