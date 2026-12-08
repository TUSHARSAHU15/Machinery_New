import React, { useState, useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import {
  MessageSquare,
  Phone,
  ShieldCheck,
  Wrench,
  ArrowLeft,
  Play,
  Film,
  Image as ImageIcon,
  ZoomIn,
} from 'lucide-react';
import { formatPrice, getWhatsAppUrl } from '../data/machinery';
import { useMedia } from '../context/MediaContext';
import { MachineVideoItem } from '../types';
import { parseVideoSource } from '../utils/mediaHelpers';
import { ImageLightboxModal } from '../components/ImageLightboxModal';

type ActiveMedia =
  | { type: 'image'; src: string }
  | { type: 'video'; video: MachineVideoItem };

export const MachineDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { machines } = useMedia();
  const machine = machines.find((m) => m.slug === slug);

  const [activeMedia, setActiveMedia] = useState<ActiveMedia>(() => ({
    type: 'image',
    src: machine?.images[0] || '',
  }));
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (machine?.images?.[0]) {
      setActiveMedia({ type: 'image', src: machine.images[0] });
    }
  }, [slug, machine?.images?.[0]]);

  if (!machine) {
    return <Navigate to="/we-import" replace />;
  }

  const videos = machine.videos || [];
  const activeVideoParsed =
    activeMedia.type === 'video' ? parseVideoSource(activeMedia.video.url, activeMedia.video.thumbnail) : null;

  return (
    <div className="w-full bg-white">
      {/* Banner */}
      <div className="bg-[#003854] text-white py-6 px-6 md:px-10 border-b-4 border-[#e8b328]">
        <div className="max-w-4xl">
          <p className="text-[11px] font-roboto font-bold uppercase tracking-wider text-[#e8b328] mb-1">
            <Link to="/" className="hover:underline">Home</Link> / <Link to="/we-import" className="hover:underline">We Import</Link> / {machine.name}
          </p>
          <h1 className="font-heading text-xl md:text-2xl font-extrabold text-white">
            {machine.name}
          </h1>
          <p className="mt-1 text-xs text-gray-200">
            Model: {machine.model} · Condition: {machine.condition} · Status: Available to Import on Order
          </p>
        </div>
      </div>

      <div className="p-6 md:p-10 space-y-8">
        <Link
          to="/we-import"
          className="inline-flex items-center gap-1.5 text-xs font-roboto font-bold uppercase text-[#004669] hover:text-[#336699]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Machinery We Import
        </Link>

        {/* Top Section: Photos & Videos + Quick Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Photos & Video Stage */}
          <div className="lg:col-span-7 space-y-3">
            <div className="h-80 sm:h-[420px] w-full rounded-lg overflow-hidden border border-[#e1e8ed] bg-white flex items-center justify-center p-2 sm:p-4 shadow-xs relative">
              {activeMedia.type === 'image' ? (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="w-full h-full flex items-center justify-center cursor-zoom-in group relative"
                  title="Click to enlarge photo"
                >
                  <img
                    src={activeMedia.src}
                    alt={machine.name}
                    className="max-h-full max-w-full object-contain filter drop-shadow-sm"
                  />
                  <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-[#003854]/85 text-white text-[10px] font-roboto font-bold uppercase tracking-wider inline-flex items-center gap-1 opacity-85 group-hover:opacity-100 transition shadow">
                    <ZoomIn className="h-3 w-3 text-[#e8b328]" /> Enlarge
                  </span>
                </button>
              ) : activeVideoParsed?.kind === 'youtube' || activeVideoParsed?.kind === 'vimeo' ? (
                <iframe
                  src={activeVideoParsed.embedUrl}
                  title={activeMedia.video.title || machine.name}
                  className="w-full h-full rounded"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  key={activeMedia.video.url}
                  src={activeMedia.video.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full max-h-full rounded bg-black object-contain"
                />
              )}
            </div>

            {/* Unified Photos + Videos Thumbnails */}
            {(machine.images.length > 1 || videos.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {machine.images.map((img, idx) => {
                  const isActive = activeMedia.type === 'image' && activeMedia.src === img;
                  return (
                    <button
                      key={`img-${idx}`}
                      type="button"
                      onClick={() => setActiveMedia({ type: 'image', src: img })}
                      className={`relative h-16 w-20 rounded border-2 overflow-hidden bg-white transition ${
                        isActive ? 'border-[#004669] ring-2 ring-[#004669]/20' : 'border-[#e1e8ed] opacity-75 hover:opacity-100'
                      }`}
                      title={`Photo ${idx + 1}`}
                    >
                      <img src={img} alt={`${machine.name} photo ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  );
                })}

                {videos.map((video, vIdx) => {
                  const parsed = parseVideoSource(video.url, video.thumbnail);
                  const isActive = activeMedia.type === 'video' && activeMedia.video.id === video.id;
                  return (
                    <button
                      key={`vid-${video.id || vIdx}`}
                      type="button"
                      onClick={() => setActiveMedia({ type: 'video', video })}
                      className={`relative h-16 w-24 rounded border-2 overflow-hidden bg-[#002b40] flex items-center justify-center transition group ${
                        isActive ? 'border-[#e8b328] ring-2 ring-[#e8b328]/40' : 'border-[#004669]/40 opacity-85 hover:opacity-100'
                      }`}
                      title={video.title || `Working Video ${vIdx + 1}`}
                    >
                      {parsed.thumbUrl ? (
                        <img
                          src={parsed.thumbUrl}
                          alt={video.title}
                          className="w-full h-full object-cover opacity-70 group-hover:opacity-90 transition"
                        />
                      ) : (
                        <Film className="h-6 w-6 text-white/40" />
                      )}
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/35">
                        <span className="h-7 w-7 rounded-full bg-[#e8b328] text-[#003854] flex items-center justify-center shadow">
                          <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-0.5 inset-x-1 text-[9px] font-roboto font-bold uppercase text-white truncate text-center drop-shadow">
                        Video {vIdx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Details & Inquire */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <div className="flex flex-wrap gap-2 mb-2">
                <span className="inline-block px-2.5 py-1 bg-[#004669] text-white text-[11px] font-roboto font-bold uppercase tracking-wider rounded">
                  {machine.condition} Machinery
                </span>
                <span className="inline-block px-2.5 py-1 bg-[#25D366] text-white text-[11px] font-roboto font-bold uppercase tracking-wider rounded">
                  Available to Import on Order
                </span>
                {videos.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#e8b328] text-[#003854] text-[11px] font-roboto font-bold uppercase tracking-wider rounded">
                    <Play className="h-3 w-3 fill-current" /> {videos.length} Working {videos.length === 1 ? 'Video' : 'Videos'}
                  </span>
                )}
              </div>
              <h2 className="font-heading text-2xl font-bold text-[#435363] leading-tight">
                {machine.name}
              </h2>
              <p className="font-semibold text-sm text-[#004669] mt-1">
                Model: {machine.model}
              </p>
              <p className="mt-3 text-lg font-extrabold text-[#004669]">
                {formatPrice(machine.price)}
              </p>
            </div>

            <p className="text-[13px] text-[#8997a5] leading-[22px]">
              {machine.description}
            </p>

            <div className="p-4 rounded-lg bg-[#F5FAFE] border border-[#e1e8ed] space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#435363] font-semibold">
                <ShieldCheck className="h-4 w-4 text-[#e8b328]" />
                <span>Multi-point inspected & performance certified</span>
              </div>
              <div className="flex items-center gap-2 text-[#435363] font-semibold">
                <Wrench className="h-4 w-4 text-[#004669]" />
                <span>On-site installation & operator training included</span>
              </div>
            </div>

            {/* Inquire CTA */}
            <div className="space-y-2 pt-2">
              <a
                href={getWhatsAppUrl(
                  `Hello Anand Karna ji, I want a price quotation, availability and delivery schedule for ${machine.name} (Model: ${machine.model}).`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full text-center py-3 bg-[#25D366] hover:brightness-105 text-white font-roboto font-bold text-xs uppercase tracking-wider rounded transition flex items-center justify-center gap-2"
              >
                <MessageSquare className="h-4 w-4" /> Inquire via WhatsApp (+977-9857024409)
              </a>

              <a
                href="tel:+9779857024409"
                className="w-full text-center py-2.5 bg-[#004669] hover:bg-[#003854] text-white font-roboto font-bold text-xs uppercase tracking-wider rounded transition flex items-center justify-center gap-2"
              >
                <Phone className="h-4 w-4 text-[#e8b328]" /> Call Owner Anand Karna Directly
              </a>
            </div>
          </div>
        </div>

        {/* Dedicated Working Machine Videos Section (shown whenever videos are attached) */}
        {videos.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-[#eef2f5]">
            <div className="flex items-center justify-between">
              <h2 className="cg-title !mb-0">Working Machine Videos & Demos</h2>
              <span className="text-xs text-[#8997a5] font-semibold inline-flex items-center gap-1">
                <ImageIcon className="h-3.5 w-3.5 text-[#004669]" /> Real Floor Running Footage
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {videos.map((video, vIdx) => {
                const parsed = parseVideoSource(video.url, video.thumbnail);
                return (
                  <div
                    key={video.id || vIdx}
                    className="rounded-lg border border-[#e1e8ed] overflow-hidden bg-[#F5FAFE] shadow-xs"
                  >
                    <div className="aspect-video w-full bg-black">
                      {parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
                        <iframe
                          src={parsed.embedUrl}
                          title={video.title || `${machine.name} Demo ${vIdx + 1}`}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={video.url}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-contain"
                        />
                      )}
                    </div>
                    <div className="p-3 bg-white border-t border-[#eef2f5] flex items-center justify-between gap-2">
                      <p className="font-heading text-xs font-bold text-[#435363] truncate">
                        {video.title || `${machine.name} — Working Video #${vIdx + 1}`}
                      </p>
                      <span className="text-[10px] font-roboto font-bold uppercase px-2 py-0.5 rounded bg-[#004669]/10 text-[#004669] shrink-0">
                        {parsed.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Technical Specifications Table */}
        <div className="space-y-4 pt-4 border-t border-[#eef2f5]">
          <h2 className="cg-title">Technical Specifications</h2>
          <div className="border border-[#e1e8ed] rounded-md overflow-hidden bg-white text-xs">
            <div className="divide-y divide-[#eef2f5]">
              <div className="grid grid-cols-2 p-3 bg-[#F5FAFE]">
                <span className="font-bold text-[#435363]">Capacity / Production Speed</span>
                <span className="text-[#435363] font-semibold">{machine.capacity}</span>
              </div>
              <div className="grid grid-cols-2 p-3">
                <span className="font-bold text-[#435363]">Power Requirements</span>
                <span className="text-[#8997a5]">{machine.power}</span>
              </div>
              <div className="grid grid-cols-2 p-3 bg-[#F5FAFE]">
                <span className="font-bold text-[#435363]">Dimensions (L × W × H)</span>
                <span className="text-[#8997a5]">{machine.dimensions}</span>
              </div>
              {machine.specs.map(([label, val], idx) => (
                <div key={idx} className={`grid grid-cols-2 p-3 ${idx % 2 === 0 ? '' : 'bg-[#F5FAFE]'}`}>
                  <span className="font-bold text-[#435363]">{label}</span>
                  <span className="text-[#8997a5]">{val}</span>
                </div>
              ))}
              <div className="grid grid-cols-2 p-3 bg-[#F5FAFE]">
                <span className="font-bold text-[#435363]">Installation & Support</span>
                <span className="text-[#004669] font-semibold">{machine.support}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enlarge Image Lightbox */}
      <ImageLightboxModal
        isOpen={lightboxOpen}
        title={machine.name}
        subtitle={`Model: ${machine.model} · Condition: ${machine.condition}`}
        images={machine.images}
        initialIndex={
          activeMedia.type === 'image'
            ? Math.max(0, machine.images.indexOf(activeMedia.src))
            : 0
        }
        description={machine.description}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
};
