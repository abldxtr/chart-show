"use client";

import { useState, useEffect, useTransition } from "react";
import { set, get, keys, del } from "idb-keyval";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  X,
  Camera,
  Trash2,
  ExternalLink,
  Download,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface HistoryItem {
  id: string;
  url: string;
  high: string;
  low: string;
  timestamp: number;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<HistoryItem | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isPending, startTransition] = useTransition();
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const allKeys = await keys();
      const allData: HistoryItem[] = [];
      for (const key of allKeys) {
        const data = await get(key);
        if (data) allData.push(data);
      }
      setHistory(allData.sort((a, b) => b.timestamp - a.timestamp));
    } catch (error) {
      console.error("Failed to load history:", error);
    }
  };

  const handleScreenshot = async () => {
    if (!url.trim()) return;

    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/screenshot?url=${encodeURIComponent(url.trim())}`
        );
        const data = await res.json();

        if (data.error) {
          alert(data.error);
          return;
        }

        const timestamp = Date.now();
        const id = timestamp.toString();
        const item: HistoryItem = {
          id,
          url: url.trim(),
          high: data.high,
          low: data.low,
          timestamp,
        };

        setResult(item);
        await set(id, item);
        setHistory((prev) => [item, ...prev]);
        setUrl("");
      } catch (error) {
        console.error("Screenshot failed:", error);
        alert("Failed to capture screenshot. Please try again.");
      }
    });
  };

  const handleDelete = async (id: string) => {
    try {
      await del(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (result?.id === id) {
        setResult(null);
      }
    } catch (error) {
      console.error("Failed to delete item:", error);
    }
  };

  const clearUrl = () => {
    setUrl("");
  };

  const openImageViewer = (item: HistoryItem) => {
    setSelectedItem(item);
    setIsDialogOpen(true);
  };

  const downloadImage = (base64: string, filename: string) => {
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${base64}`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const ImagePreview = ({
    item,
    size = "small",
  }: {
    item: HistoryItem;
    size?: "small" | "large";
  }) => {
    const isSmall = size === "small";

    return (
      <div
        className={`flex ${
          isSmall ? "flex-col gap-2" : "flex-col lg:flex-row gap-6"
        } items-center`}
      >
        <div
          className={`flex ${
            isSmall ? "flex-col gap-2" : "flex-col lg:flex-row gap-6"
          } w-full`}
        >
          <div className="flex flex-col items-center space-y-2">
            <Badge variant="secondary" className="text-xs">
              High Quality (1920×1080)
            </Badge>
            <div className="relative group">
              <img
                src={`data:image/png;base64,${item.high}`}
                alt="High quality screenshot"
                className={`${
                  isSmall ? "w-32 h-20" : "w-full max-w-sm h-64"
                } object-cover object-top border rounded-lg cursor-pointer hover:opacity-90 transition-opacity shadow-sm bg-white`}
                onClick={() => !isSmall && openImageViewer(item)}
              />
              {!isSmall && (
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center">
                  <ExternalLink className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              )}
            </div>
            {!isSmall && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadImage(item.high, `${item.url}-high.png`)}
                className="w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            )}
          </div>

          <div className="flex flex-col items-center space-y-2">
            <Badge variant="secondary" className="text-xs">
              Low Quality (854×480)
            </Badge>
            <div className="relative group">
              <img
                src={`data:image/png;base64,${item.low}`}
                alt="Low quality screenshot"
                className={`${
                  isSmall ? "w-32 h-20" : "w-full max-w-sm h-64"
                } object-cover object-top border rounded-lg cursor-pointer hover:opacity-90 transition-opacity shadow-sm bg-white`}
                onClick={() => !isSmall && openImageViewer(item)}
              />
              {!isSmall && (
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center">
                  <ExternalLink className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              )}
            </div>
            {!isSmall && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadImage(item.low, `${item.url}-low.png`)}
                className="w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent">
            ShotWeb
          </h1>
          <p className="text-slate-600 text-lg">
            Capture beautiful screenshots of any website in multiple qualities
          </p>
        </div>

        {/* Input Form */}
        <Card className="mb-8 shadow-lg border-0 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Input
                  type="text"
                  placeholder="Enter website URL (e.g., google.com)"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="pr-10 h-12 text-lg border-slate-200 focus:border-blue-500 focus:ring-blue-500"
                  onKeyPress={(e) => e.key === "Enter" && handleScreenshot()}
                />
                {url && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearUrl}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 hover:bg-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
              <Button
                onClick={handleScreenshot}
                disabled={!url.trim() || isPending}
                className="h-12 px-8 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Capturing...
                  </>
                ) : (
                  <>
                    <Camera className="w-5 h-5 mr-2" />
                    Capture
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Loading State */}
        {isPending && (
          <Card className="mb-8 border-blue-200 bg-blue-50/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-center space-x-4">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <div className="text-center">
                  <p className="text-lg font-medium text-blue-900">
                    Taking screenshots...
                  </p>
                  <p className="text-sm text-blue-700">
                    This may take a few seconds
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Latest Result */}
        {result && !isPending && (
          <Card className="mb-8 shadow-lg border-green-200 bg-green-50/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-green-900">
                  Latest Screenshot
                </h3>
                <Badge
                  variant="outline"
                  className="text-green-700 border-green-300"
                >
                  {result.url}
                </Badge>
              </div>
              <ImagePreview item={result} size="large" />
            </CardContent>
          </Card>
        )}

        {/* History */}
        {history.length > 0 && (
          <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <h3 className="text-2xl font-semibold mb-6 text-slate-800">
                History
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {history.map((item) => (
                  <Card
                    key={item.id}
                    className="group hover:shadow-lg transition-all duration-200 border-slate-200"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <p className="font-medium text-sm text-slate-700 truncate flex-1 mr-2">
                          {item.url}
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(item.id)}
                          className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>

                      <div
                        className="cursor-pointer"
                        onClick={() => openImageViewer(item)}
                      >
                        <ImagePreview item={item} size="small" />
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <p className="text-xs text-slate-500">
                          {formatDate(item.timestamp)}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openImageViewer(item)}
                          className="text-xs"
                        >
                          View Full
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Image Viewer Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
            <DialogHeader className="pb-4">
              <DialogTitle className="flex items-center justify-between">
                <span className="text-xl font-semibold">
                  Screenshot Preview
                </span>
                {selectedItem && (
                  <Badge variant="outline" className="ml-2">
                    {selectedItem.url}
                  </Badge>
                )}
              </DialogTitle>
            </DialogHeader>
            {selectedItem && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row gap-6 items-start">
                  <div className="flex flex-col items-center space-y-3 flex-1">
                    <Badge variant="secondary" className="text-sm">
                      High Quality (1920×1080)
                    </Badge>
                    <div className="w-full max-w-md">
                      <img
                        src={`data:image/png;base64,${selectedItem.high}`}
                        alt="High quality screenshot"
                        className="w-full h-auto max-h-96 object-cover object-top border rounded-lg shadow-sm bg-white"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadImage(
                          selectedItem.high,
                          `${selectedItem.url}-high.png`
                        )
                      }
                      className="w-full max-w-md"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download High Quality
                    </Button>
                  </div>

                  <div className="flex flex-col items-center space-y-3 flex-1">
                    <Badge variant="secondary" className="text-sm">
                      Low Quality (854×480)
                    </Badge>
                    <div className="w-full max-w-md">
                      <img
                        src={`data:image/png;base64,${selectedItem.low}`}
                        alt="Low quality screenshot"
                        className="w-full h-auto max-h-96 object-cover object-top border rounded-lg shadow-sm bg-white"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadImage(
                          selectedItem.low,
                          `${selectedItem.url}-low.png`
                        )
                      }
                      className="w-full max-w-md"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download Low Quality
                    </Button>
                  </div>
                </div>

                <div className="text-center pt-4 border-t">
                  <p className="text-sm text-slate-600">
                    Captured on {formatDate(selectedItem.timestamp)}
                  </p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
