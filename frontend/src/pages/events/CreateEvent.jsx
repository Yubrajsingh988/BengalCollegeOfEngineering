import { useEffect, useState } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { ArrowLeft, Loader2, Plus, Trash2, Info, CalendarClock, MapPin, Settings2, ListPlus, Sparkles } from 'lucide-react';
import { createEvent, getEventById, updateEvent } from '../../api/events.api';
import toast from 'react-hot-toast';

export default function CreateEvent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const communityId = location.state?.communityId || null;

  const { register, handleSubmit, watch, control, reset, setValue, formState: { errors } } = useForm({
    mode: 'onChange',
    defaultValues: {
      title: '',
      description: '',
      bannerUrl: '',
      category: 'workshop',
      tags: '',
      startTime: '',
      endTime: '',
      registrationDeadline: '',
      isVirtual: false,
      meetingLink: '',
      venue: '',
      capacity: '',
      targetRoles: ['student', 'alumni'],
      agenda: []
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "agenda"
  });

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditMode);

  const isVirtual = watch('isVirtual');

  useEffect(() => {
    if (!isEditMode) return;

    const loadEvent = async () => {
      try {
        setInitialLoading(true);
        const res = await getEventById(id);
        const event = res.data?.event;
        reset({
          title: event.title || '',
          description: event.description || '',
          bannerUrl: event.bannerUrl || '',
          category: event.category || 'workshop',
          tags: event.tags?.join(', ') || '',
          startTime: toDatetimeLocal(event.startTime),
          endTime: toDatetimeLocal(event.endTime),
          registrationDeadline: event.registrationDeadline ? toDatetimeLocal(event.registrationDeadline) : '',
          isVirtual: !!event.isVirtual,
          meetingLink: event.meetingLink || '',
          venue: event.venue || '',
          capacity: event.capacity || '',
          targetRoles: event.targetRoles?.length ? event.targetRoles : ['student', 'alumni'],
          agenda: event.agenda || []
        });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load event');
        navigate('/events/my-events');
      } finally {
        setInitialLoading(false);
      }
    };

    loadEvent();
  }, [id, isEditMode, navigate, reset]);

  const onSubmit = async (data) => {
    const startDate = new Date(data.startTime);
    const endDate = new Date(data.endTime);
    
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      toast.error("Invalid date format");
      return;
    }

    if (endDate <= startDate) {
      toast.error("End time must be after start time");
      return;
    }
    
    if (data.registrationDeadline) {
      const regDeadline = new Date(data.registrationDeadline);
      if (regDeadline >= startDate) {
        toast.error("Registration deadline must be before event start time");
        return;
      }
    }

    if (data.isVirtual && !data.meetingLink?.trim()) {
      toast.error("Meeting link is required for virtual events");
      return;
    }

    if (!data.isVirtual && !data.venue?.trim()) {
      toast.error("Venue is required for physical events");
      return;
    }

    if (!data.targetRoles || data.targetRoles.length === 0) {
      toast.error("Select at least one target role");
      return;
    }

    try {
      setLoading(true);
      
      const formattedData = {
        title: data.title?.trim(),
        description: data.description?.trim(),
        category: data.category,
        tags: data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        registrationDeadline: data.registrationDeadline ? new Date(data.registrationDeadline).toISOString() : null,
        isVirtual: data.isVirtual,
        meetingLink: data.isVirtual ? data.meetingLink?.trim() : null,
        venue: !data.isVirtual ? data.venue?.trim() : null,
        bannerUrl: data.bannerUrl?.trim() || null,
        capacity: data.capacity ? parseInt(data.capacity, 10) : null,
        targetRoles: data.targetRoles || [],
        agenda: data.agenda?.filter(a => a.title && a.time) || [],
        communityId: communityId || undefined
      };

      if (isEditMode) {
        await updateEvent(id, formattedData);
        toast.success('Event updated successfully!');
      } else {
        await createEvent(formattedData);
        toast.success('Event created successfully!');
      }
      navigate('/events/my-events');
    } catch (err) {
      console.error('Error creating/updating event:', err);
      const errorMsg = err.response?.data?.message || `Failed to ${isEditMode ? 'update' : 'create'} event`;
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium animate-pulse">Loading event details...</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pb-20">
      {/* Decorative Background */}
      <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-indigo-50 to-transparent -z-10" />
      <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-teal-400/10 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute top-[20%] left-[-5%] w-72 h-72 bg-indigo-400/10 rounded-full blur-3xl -z-10 pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 pt-8">
        <button 
          onClick={() => navigate(-1)}
          className="group flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-medium mb-6 transition-colors"
        >
          <div className="p-2 rounded-full bg-white shadow-sm border border-slate-200 group-hover:border-indigo-200 group-hover:bg-indigo-50 transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </div>
          Back to Events
        </button>

        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center p-3 bg-gradient-to-br from-indigo-500 to-teal-400 rounded-2xl shadow-lg shadow-indigo-200 mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-slate-800 tracking-tight mb-3">
            {isEditMode ? 'Update Event' : 'Host a New Event'}
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            {isEditMode 
              ? 'Modify the details of your event below to keep everyone updated.' 
              : 'Bring people together. Fill out the details below to publish your event to the community.'}
          </p>
        </div>

        <div className="bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 border border-white p-6 md:p-10">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">
            
            {/* Basic Info Section */}
            <section>
              <div className="flex items-center gap-3 mb-6 border-b border-slate-200/60 pb-4">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                  <Info className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Basic Info</h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Event Title <span className="text-rose-500">*</span></label>
                  <input 
                    type="text" 
                    className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                    placeholder="e.g., Web3 Masterclass: From Zero to Hero"
                    {...register('title', { required: 'Title is required', minLength: 3, maxLength: 150 })}
                  />
                  {errors.title && <p className="text-rose-500 text-sm mt-1.5 flex items-center gap-1"><Info className="w-4 h-4"/>{errors.title.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Description <span className="text-rose-500">*</span></label>
                  <textarea 
                    className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm resize-y"
                    rows="5"
                    placeholder="What is this event about? Who should attend? What will they learn?"
                    {...register('description', { required: 'Description is required', minLength: 20, maxLength: 10000 })}
                  ></textarea>
                  {errors.description && <p className="text-rose-500 text-sm mt-1.5 flex items-center gap-1"><Info className="w-4 h-4"/>{errors.description.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Banner Image URL</label>
                  <input 
                    type="url" 
                    className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                    placeholder="https://example.com/banner.jpg"
                    {...register('bannerUrl')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Category</label>
                    <select 
                      className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm capitalize"
                      {...register('category')}
                    >
                      {["hackathon", "workshop", "seminar", "placement-drive", "coding-contest", "webinar", "community-meetup", "alumni-talk", "mentorship-session", "faculty-session", "sports", "cultural", "other"].map(c => (
                        <option key={c} value={c}>{c.replace('-', ' ')}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Tags <span className="text-slate-500 font-normal">(comma separated)</span></label>
                    <input 
                      type="text" 
                      className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                      placeholder="e.g., tech, web3, career"
                      {...register('tags')}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Date & Time Section */}
            <section>
              <div className="flex items-center gap-3 mb-6 border-b border-slate-200/60 pb-4">
                <div className="p-2 bg-teal-100 text-teal-600 rounded-lg">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Date & Time</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Start Time <span className="text-rose-500">*</span></label>
                  <input 
                    type="datetime-local" 
                    className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                    {...register('startTime', { required: 'Start time is required' })}
                  />
                  {errors.startTime && <p className="text-rose-500 text-sm mt-1.5 flex items-center gap-1"><Info className="w-4 h-4"/>{errors.startTime.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">End Time <span className="text-rose-500">*</span></label>
                  <input 
                    type="datetime-local" 
                    className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                    {...register('endTime', { required: 'End time is required' })}
                  />
                  {errors.endTime && <p className="text-rose-500 text-sm mt-1.5 flex items-center gap-1"><Info className="w-4 h-4"/>{errors.endTime.message}</p>}
                </div>
              </div>
            </section>

            {/* Location Section */}
            <section>
              <div className="flex items-center gap-3 mb-6 border-b border-slate-200/60 pb-4">
                <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                  <MapPin className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Location</h2>
              </div>
              
              <div className="space-y-6">
                <label className="flex items-center gap-3 p-4 border border-indigo-100 bg-indigo-50/50 rounded-xl cursor-pointer hover:bg-indigo-50 transition-colors w-max">
                  <div className="relative flex items-center">
                    <input 
                      type="checkbox" 
                      className="w-5 h-5 text-indigo-600 rounded border-indigo-300 focus:ring-indigo-500 focus:ring-offset-0"
                      {...register('isVirtual')}
                    />
                  </div>
                  <span className="font-semibold text-indigo-900">This is a virtual event (Online)</span>
                </label>

                {isVirtual ? (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Meeting Link <span className="text-rose-500">*</span></label>
                    <input 
                      type="url" 
                      className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                      placeholder="https://zoom.us/j/123... or https://meet.google.com/..."
                      {...register('meetingLink', { 
                        validate: (value) => {
                          if (isVirtual && !value?.trim()) return 'Meeting link is required for virtual events';
                          if (value && !/^https?:\/\/.+/.test(value)) return 'Must be a valid URL starting with http:// or https://';
                          return true;
                        }
                      })}
                    />
                    {errors.meetingLink && <p className="text-rose-500 text-sm mt-1.5 flex items-center gap-1"><Info className="w-4 h-4"/>{errors.meetingLink.message}</p>}
                  </div>
                ) : (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Venue Address <span className="text-rose-500">*</span></label>
                    <input 
                      type="text" 
                      className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                      placeholder="e.g., Auditorium A, Block B"
                      {...register('venue', { 
                        validate: (value) => {
                          if (!isVirtual && !value?.trim()) return 'Venue is required for physical events';
                          if (value && value.trim().length < 3) return 'Venue must be at least 3 characters';
                          return true;
                        }
                      })}
                    />
                    {errors.venue && <p className="text-rose-500 text-sm mt-1.5 flex items-center gap-1"><Info className="w-4 h-4"/>{errors.venue.message}</p>}
                  </div>
                )}
              </div>
            </section>

            {/* Registration Settings */}
            <section>
              <div className="flex items-center gap-3 mb-6 border-b border-slate-200/60 pb-4">
                <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                  <Settings2 className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Registration Settings</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Capacity <span className="text-slate-500 font-normal">(Leave empty for unlimited)</span></label>
                  <input 
                    type="number" 
                    min="1"
                    className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                    placeholder="e.g. 100"
                    {...register('capacity')}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Registration Deadline</label>
                  <input 
                    type="datetime-local" 
                    className="w-full px-5 py-3.5 bg-white/60 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-300 outline-none shadow-sm"
                    {...register('registrationDeadline')}
                  />
                </div>
              </div>
              
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6">
                 <label className="block text-base font-bold text-slate-800 mb-4">Who can attend this event?</label>
                 <div className="flex flex-wrap gap-4">
                   {['student', 'alumni', 'faculty'].map(role => (
                     <label key={role} className="relative flex items-center cursor-pointer">
                       <input 
                         type="checkbox" 
                         value={role}
                         className="peer sr-only"
                         checked={watch('targetRoles')?.includes(role) || false}
                         onChange={(e) => {
                           const current = watch('targetRoles') || [];
                           if (e.target.checked) {
                             setValue('targetRoles', [...current, role]);
                           } else {
                             setValue('targetRoles', current.filter(r => r !== role));
                           }
                         }}
                       />
                       <div className="px-5 py-2.5 rounded-xl border-2 border-slate-200 bg-white text-slate-600 font-medium transition-all peer-checked:border-indigo-500 peer-checked:bg-indigo-50 peer-checked:text-indigo-700 hover:border-indigo-200 capitalize shadow-sm">
                         {role}s
                       </div>
                     </label>
                   ))}
                 </div>
              </div>
            </section>

            {/* Agenda Section */}
            <section>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-200/60 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <ListPlus className="w-5 h-5" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800">Event Agenda</h2>
                </div>
                <button
                  type="button"
                  onClick={() => append({ time: '', title: '', speaker: '', description: '' })}
                  disabled={fields.length >= 30}
                  className="px-4 py-2 bg-blue-50 text-blue-600 font-semibold rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" /> Add Session
                </button>
              </div>
              
              <div className="space-y-4">
                {fields.map((item, index) => (
                  <div key={item.id} className="group bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all relative grid grid-cols-1 md:grid-cols-2 gap-5">
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="absolute -top-3 -right-3 bg-white text-rose-500 p-2 rounded-full shadow-md hover:bg-rose-50 border border-slate-100 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Remove session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">Time Slot <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        placeholder="e.g., 10:00 AM - 11:30 AM"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                        {...register(`agenda.${index}.time`, { required: 'Time is required' })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">Session Title <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        placeholder="e.g., Keynote Speech"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                        {...register(`agenda.${index}.title`, { required: 'Title is required' })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">Speaker <span className="text-slate-500 font-normal">(Optional)</span></label>
                      <input
                        type="text"
                        placeholder="e.g., John Doe"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                        {...register(`agenda.${index}.speaker`)}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">Brief Description <span className="text-slate-500 font-normal">(Optional)</span></label>
                      <input
                        type="text"
                        placeholder="What will be covered?"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                        {...register(`agenda.${index}.description`)}
                      />
                    </div>
                  </div>
                ))}
                
                {fields.length === 0 && (
                  <div className="py-12 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-500 bg-slate-50/50">
                    <ListPlus className="w-12 h-12 text-slate-300 mb-3" />
                    <p className="font-medium text-lg text-slate-600">No agenda items yet</p>
                    <p className="text-sm text-slate-500">Click "Add Session" to build your event timeline.</p>
                  </div>
                )}
              </div>
            </section>

            {/* Submit Action */}
            <div className="pt-8 flex flex-col sm:flex-row justify-end gap-4 border-t border-slate-200/60 mt-12">
              <button 
                type="button" 
                onClick={() => navigate(-1)}
                className="px-8 py-3.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors w-full sm:w-auto"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading}
                className="px-8 py-3.5 bg-gradient-to-r from-indigo-600 to-teal-500 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:shadow-xl hover:-translate-y-0.5 hover:from-indigo-700 hover:to-teal-600 active:translate-y-0 transition-all flex items-center justify-center min-w-[200px] w-full sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    {isEditMode ? 'Updating...' : 'Publishing...'}
                  </>
                ) : (
                  <>
                    {isEditMode ? 'Save Changes' : 'Publish Event'}
                    <Sparkles className="w-5 h-5 ml-2" />
                  </>
                )}
              </button>
            </div>
            
          </form>
        </div>
      </div>
    </div>
  );
}

function toDatetimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}
