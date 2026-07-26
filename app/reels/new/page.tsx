"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { ArrowLeft, Save, Plus, Trash, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useStore } from "@/lib/store";

interface ReelEntry {
  title: string;
  url: string;
  platform: string;
  publishTime: string;
}

interface BulkReelForm {
  editorId: string;
  clientId: string;
  numberOfReels: number;
  reels: ReelEntry[];
}

// Basic Regex for URL Validation
const urlRegex = {
  Instagram: /^https:\/\/(www\.)?instagram\.com\/reel\/[A-Za-z0-9_-]+\/?/,
  YouTube: /^https:\/\/(www\.)?youtube\.com\/shorts\/[A-Za-z0-9_-]+\/?/,
  TikTok: /^https:\/\/(www\.)?(tiktok\.com\/@[A-Za-z0-9_.-]+\/video\/[0-9]+|vt\.tiktok\.com\/[A-Za-z0-9_-]+)\/?/,
  Facebook: /^https:\/\/(www\.)?facebook\.com\/reel\/[0-9]+\/?/,
};

export default function NewReelPage() {
  const router = useRouter();
  const { updateEditor, editors, clients } = useStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [urlErrors, setUrlErrors] = useState<Record<number, string>>({});
  
  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<BulkReelForm>({
    defaultValues: {
      numberOfReels: 1,
      reels: [{ title: "", url: "", platform: "Instagram", publishTime: "" }]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "reels"
  });

  const numberOfReels = watch("numberOfReels");

  const handleReelCountChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const count = parseInt(e.target.value);
    if (count > fields.length) {
      for (let i = fields.length; i < count; i++) {
        append({ title: "", url: "", platform: "Instagram", publishTime: "" });
      }
    } else if (count < fields.length) {
      for (let i = fields.length - 1; i >= count; i--) {
        remove(i);
      }
    }
  };

  const validateUrls = (data: BulkReelForm): boolean => {
    let isValid = true;
    const newErrors: Record<number, string> = {};
    
    data.reels.forEach((reel, index) => {
      if (reel.url) {
        const regex = urlRegex[reel.platform as keyof typeof urlRegex];
        if (regex && !regex.test(reel.url)) {
          newErrors[index] = `This doesn't look like a real ${reel.platform} short link.`;
          isValid = false;
        }
      }
    });
    
    setUrlErrors(newErrors);
    return isValid;
  };

  const onSubmit = (data: BulkReelForm) => {
    if (!validateUrls(data)) return;
    
    setIsSubmitting(true);
    
    // Simulate API delay
    setTimeout(async () => {
      const editor = editors.find(e => e.id === data.editorId);
      if (editor) {
        const newPostsCount = (editor.total_posts || 0) + data.reels.length;
        await updateEditor(editor.id, { total_posts: newPostsCount });
      }
      
      router.push("/");
    }, 1000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex items-center gap-4">
        <Link href="/reels" className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white transition">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white">Bulk Add Reels</h2>
          <p className="text-zinc-400 mt-1">Assign an editor and add multiple reels at once.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <div className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-2xl backdrop-blur-sm space-y-6">
          <h3 className="text-lg font-semibold text-white border-b border-zinc-800 pb-4">Assignment</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Assign Editor *</label>
              <select 
                {...register("editorId", { required: true })}
                className="w-full bg-[#040404] border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 outline-none focus:border-blue-500 transition appearance-none"
              >
                <option value="">Select Editor...</option>
                {editors.map(editor => (
                  <option key={editor.id} value={editor.id}>{editor.name}</option>
                ))}
              </select>
              {errors.editorId && <span className="text-xs text-red-500">Editor is required</span>}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Select Client *</label>
              <select 
                {...register("clientId", { required: true })}
                className="w-full bg-[#040404] border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 outline-none focus:border-blue-500 transition appearance-none"
              >
                <option value="">Select Client...</option>
                {clients.map(client => (
                  <option key={client.id} value={client.id}>{client.company_name}</option>
                ))}
              </select>
              {errors.clientId && <span className="text-xs text-red-500">Client is required</span>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-zinc-300">Number of Reels</label>
              <select 
                {...register("numberOfReels")}
                onChange={handleReelCountChange}
                className="w-full bg-[#040404] border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 outline-none focus:border-blue-500 transition appearance-none"
              >
                {[1, 2, 3, 4, 5, 10].map(num => (
                  <option key={num} value={num}>{num} Reel{num > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-white">Reel Details</h3>
          
          {fields.map((field, index) => (
            <div key={field.id} className="p-6 bg-zinc-900/50 border border-zinc-800 rounded-2xl backdrop-blur-sm relative group">
              <div className="absolute -left-3 -top-3 w-8 h-8 bg-zinc-800 rounded-full flex items-center justify-center font-bold text-sm text-zinc-300 border border-zinc-700">
                {index + 1}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-12 space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Video Title *</label>
                  <input 
                    {...register(`reels.${index}.title` as const, { required: true })}
                    className="w-full bg-[#040404] border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 outline-none focus:border-blue-500 transition"
                    placeholder="e.g. Gym Workout Edit"
                  />
                </div>

                <div className="md:col-span-3 space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Platform</label>
                  <select 
                    {...register(`reels.${index}.platform` as const)}
                    className="w-full bg-[#040404] border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 outline-none focus:border-blue-500 transition appearance-none"
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="YouTube">YouTube</option>
                    <option value="TikTok">TikTok</option>
                    <option value="Facebook">Facebook</option>
                  </select>
                </div>

                <div className="md:col-span-6 space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Link URL *</label>
                  <input 
                    {...register(`reels.${index}.url` as const, { required: true })}
                    className="w-full bg-[#040404] border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 outline-none focus:border-blue-500 transition"
                    placeholder="Paste the reel link here..."
                  />
                  {urlErrors[index] && (
                    <div className="flex items-center text-xs text-red-500 mt-1">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      {urlErrors[index]}
                    </div>
                  )}
                </div>

                <div className="md:col-span-3 space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Publish Date</label>
                  <input 
                    type="date"
                    {...register(`reels.${index}.publishTime` as const)}
                    className="w-full bg-[#040404] border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 outline-none focus:border-blue-500 transition"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-4">
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="flex items-center px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
            ) : (
              <Save className="h-5 w-5 mr-2" />
            )}
            {isSubmitting ? "Saving..." : "Save All Reels"}
          </button>
        </div>
      </form>
    </div>
  );
}
