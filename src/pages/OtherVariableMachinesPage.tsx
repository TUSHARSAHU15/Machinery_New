import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Image as ImageIcon,
  Video,
  MessageSquare,
  Phone,
  X,
  ZoomIn,
  Layers,
} from 'lucide-react';
import { getWhatsAppUrl } from '../data/machinery';
import { useMedia } from '../context/MediaContext';
import { isVideoMedia, parseVideoSource } from '../utils/mediaHelpers';

export const OtherVariableMachinesPage: React.FC = () => {
  const { otherMachines } = useMedia();
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    caption?: string;
    description?: string;
  } | null>(null);

  return (
    <div className="w-full bg-white">
      {/* Page Title Banner */}
      <div className="bg-[#003854] text-white py-8 px-6 md:px-10 border-b-4 border-[#e8b328]">
        <div className="max-w-4xl">
          <p className="text-[11px] font-roboto font-bold uppercase tracking-wider text-[#e8b328] mb-1">
            <Link to="/" className="hover:underline">Home</Link> / {otherMachines.heading}
          </p>
          <h1 className="font-heading text-2xl md:text-3xl font-extrabold text-white">
            {otherMachines.heading}
          </h1>
          {otherMachines.subtitle && (
            <p className="mt-2 text-xs md:text-sm text-gray-200">
              {otherMachines.subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="p-6 md:p-10 space-y-10">
        {/* Editable Description / Overview Content Box */}
        {otherMachines.description && otherMachines.description.trim() && (
          <div className="p-5 sm:p-6 rounded-lg bg-[#F5FAFE] border-l-4 border-[#004669] shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-[#004669] font-heading font-bold text-sm">
              <Layers className="h-4 w-4 text-[#e8b328]" />
              <span>Overview &amp; Custom Sourcing Information</span>
            </div>
            <p className="text-[13px] text-[#435363] leading-[22px] whitespace-pre-line">
              {otherMachines.description}
            </p>
          </div>
        )}

        {/* Photos & Descriptions Grid */}
        {otherMachines.photos.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#eef2f5] pb-2">
              <div>
                <h2 className="cg-title !mb-0 flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-[#004669]" />
                  {otherMachines.heading} Gallery &amp; Details ({otherMachines.photos.length})
                </h2>
                <p className="text-xs text-[#8997a5] mt-0.5">
                  Click any photo to view full size, play machine videos, or inquire directly via WhatsApp
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {otherMachines.photos.map((photo) => {
                const isVideo = isVideoMedia(photo.url, photo.mediaType);
                const parsedVideo = isVideo ? parseVideoSource(photo.url) : null;
                return (
                  <div
                    key={photo.id}
                    className="border border-[#e1e8ed] rounded-lg overflow-hidden bg-white hover:border-[#004669] hover:shadow-md transition shadow-xs group flex flex-col justify-between"
                  >
                    <div>
                      {isVideo && parsedVideo ? (
                        <div className="relative h-60 w-full bg-black border-b border-[#f1f5f9]">
                          {parsedVideo.kind === 'youtube' || parsedVideo.kind === 'vimeo' ? (
                            <iframe
                              src={parsedVideo.embedUrl}
                              title={photo.caption || otherMachines.heading}
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          ) : (
                            <video
                              src={photo.url}
                              controls
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-contain"
                            />
                          )}
                          <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#e8b328] text-[#003854] text-[10px] font-roboto font-bold uppercase shadow">
                            {parsedVideo.label}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(photo)}
                          className="relative h-60 w-full bg-white flex items-center justify-center p-3 border-b border-[#f1f5f9] overflow-hidden cursor-zoom-in"
                          title="Click to enlarge photo"
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption || otherMachines.heading}
                            className="max-h-full max-w-full object-contain filter drop-shadow-sm group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute bottom-2.5 right-2.5 bg-[#003854]/80 text-white text-[10px] font-roboto font-bold px-2 py-1 rounded inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                            <ZoomIn className="h-3 w-3" /> Enlarge
                          </span>
                        </button>
                      )}

                      <div className="p-4 space-y-2">
                        {photo.caption && (
                          <h3 className="font-heading text-sm font-bold text-[#435363] group-hover:text-[#004669] transition">
                            {photo.caption}
                          </h3>
                        )}
                        {photo.description && (
                          <p className="text-[12px] text-[#8997a5] leading-relaxed whitespace-pre-line">
                            {photo.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="p-4 pt-0">
                      <div className="pt-2.5 border-t border-[#f1f5f9] flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#004669]">
                          Available on Order
                        </span>
                        <a
                          href={getWhatsAppUrl(
                            `Hello Mr. Anand Karna ji, I would like details & price for "${photo.caption || otherMachines.heading}".`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-bold text-[#25D366] hover:underline uppercase tracking-wider inline-flex items-center gap-1"
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> Inquire on WhatsApp »
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Working Videos Section */}
        {otherMachines.videos.length > 0 && (
          <section className="space-y-5 pt-4 border-t border-[#eef2f5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#eef2f5] pb-2">
              <div>
                <h2 className="cg-title !mb-0 flex items-center gap-2">
                  <Video className="h-4 w-4 text-[#004669]" />
                  Working Machine Videos ({otherMachines.videos.length})
                </h2>
                <p className="text-xs text-[#8997a5] mt-0.5">
                  Watch running machinery trials and production demonstrations
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {otherMachines.videos.map((video, vIdx) => {
                const parsed = parseVideoSource(video.url, video.thumbnail);
                return (
                  <div
                    key={video.id || vIdx}
                    className="rounded-lg border border-[#e1e8ed] overflow-hidden bg-white shadow-xs hover:border-[#004669] transition flex flex-col"
                  >
                    <div className="aspect-video w-full bg-black">
                      {parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
                        <iframe
                          src={parsed.embedUrl}
                          title={video.title || `${otherMachines.heading} Video #${vIdx + 1}`}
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
                    <div className="p-4 space-y-1.5 bg-[#F5FAFE]/50 border-t border-[#eef2f5] flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-heading text-sm font-bold text-[#435363]">
                          {video.title || `Machine Video #${vIdx + 1}`}
                        </h3>
                        <span className="text-[10px] font-roboto font-bold uppercase px-2 py-0.5 rounded bg-[#004669]/10 text-[#004669] shrink-0">
                          {parsed.label}
                        </span>
                      </div>
                      {video.description && (
                        <p className="text-[12px] text-[#8997a5] leading-relaxed whitespace-pre-line">
                          {video.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Bottom Inquiry Callout */}
        <div className="bg-[#003854] text-white p-6 md:p-8 rounded-lg flex flex-col md:flex-row items-center justify-between gap-6 border-l-8 border-[#e8b328]">
          <div className="space-y-1.5 text-center md:text-left">
            <h3 className="font-heading text-lg font-bold text-white">
              Looking for Specialized or Custom-Sourced Machinery?
            </h3>
            <p className="text-xs text-gray-300 max-w-xl">
              Share your required sheet size, paper thickness, or production speed with Director Mr. Anand Karna. We source and inspect specialized equipment directly for your plant.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 shrink-0">
            <a
              href={getWhatsAppUrl(
                `Hello Mr. Anand Karna ji, I would like to inquire about ${otherMachines.heading}.`
              )}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 bg-[#25D366] hover:brightness-105 text-white font-roboto font-bold text-xs uppercase tracking-wider rounded transition inline-flex items-center gap-1.5"
            >
              <MessageSquare className="h-4 w-4" /> WhatsApp Inquiry
            </a>
            <a
              href="tel:+9779857024409"
              className="px-5 py-2.5 bg-[#e8b328] hover:brightness-95 text-[#003854] font-roboto font-bold text-xs uppercase tracking-wider rounded transition inline-flex items-center gap-1.5"
            >
              <Phone className="h-4 w-4" /> Call +977-9857024409
            </a>
          </div>
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#003854] px-4 py-3 flex items-center justify-between text-white">
              <p className="font-heading text-sm font-bold truncate">
                {lightboxPhoto.caption || otherMachines.heading}
              </p>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1 rounded hover:bg-white/15"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 bg-black/5 flex-1 overflow-auto flex items-center justify-center">
              <img
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption || otherMachines.heading}
                className="max-h-[68vh] w-auto object-contain rounded"
              />
            </div>
            {lightboxPhoto.description && (
              <div className="p-4 bg-white border-t border-[#eef2f5] text-xs text-[#435363] whitespace-pre-line">
                {lightboxPhoto.description}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
