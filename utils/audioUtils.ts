
// A global AudioContext is needed for decoding audio data.
const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

/**
 * Encodes an AudioBuffer into a WAV file format Blob.
 * @param buffer The AudioBuffer to encode.
 * @returns A Blob representing the WAV file.
 */
const audioBufferToWavBlob = (buffer: AudioBuffer): Blob => {
    const numOfChan = buffer.numberOfChannels;
    const
    len = buffer.length * numOfChan * 2 + 44;
    const bufferOut = new ArrayBuffer(len);
    const view = new DataView(bufferOut);
    const channels = [];
    let i;
    let sample;
    let offset = 0;
    let pos = 0;

    // write WAVE header
    setUint32(0x46464952); // "RIFF"
    setUint32(len - 8); // file length - 8
    setUint32(0x45564157); // "WAVE"

    setUint32(0x20746d66); // "fmt " chunk
    setUint32(16); // length = 16
    setUint16(1); // PCM (uncompressed)
    setUint16(numOfChan);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
    setUint16(numOfChan * 2); // block-align
    setUint16(16); // 16-bit
    setUint32(0x61746164); // "data" - chunk
    setUint32(len - pos - 4); // chunk length

    // write interleaved data
    for (i = 0; i < buffer.numberOfChannels; i++) {
        channels.push(buffer.getChannelData(i));
    }

    while (pos < len) {
        for (i = 0; i < numOfChan; i++) {
            // interleave channels
            sample = Math.max(-1, Math.min(1, channels[i][offset])); // clamp
            sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0; // scale to 16-bit signed int
            view.setInt16(pos, sample, true); // write 16-bit sample
            pos += 2;
        }
        offset++; // next source sample
    }

    return new Blob([view], { type: 'audio/wav' });

    function setUint16(data: number) {
        view.setUint16(pos, data, true);
        pos += 2;
    }

    function setUint32(data: number) {
        view.setUint32(pos, data, true);
        pos += 4;
    }
};


/**
 * Extracts audio from a video file, decodes it, and splits it into chunks.
 * @param file The video file.
 * @param chunkDuration Duration of each chunk in seconds.
 * @param overlapDuration Duration of the overlap between chunks in seconds.
 * @returns A promise that resolves to an array of audio chunk blobs with their start times.
 */
export const chunkVideo = async (
    file: File,
    chunkDuration: number,
    overlapDuration: number
): Promise<{ blob: Blob; startTime: number }[]> => {

    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const sampleRate = audioBuffer.sampleRate;
    const totalSamples = audioBuffer.length;
    const chunkSamples = chunkDuration * sampleRate;
    const overlapSamples = overlapDuration * sampleRate;
    const chunks: { blob: Blob; startTime: number }[] = [];

    let currentSample = 0;

    while (currentSample < totalSamples) {
        const startSample = currentSample;
        const endSample = Math.min(startSample + chunkSamples, totalSamples);
        const chunkLength = endSample - startSample;

        const chunkBuffer = audioContext.createBuffer(
            audioBuffer.numberOfChannels,
            chunkLength,
            sampleRate
        );

        for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
            const channelData = audioBuffer.getChannelData(i).slice(startSample, endSample);
            chunkBuffer.copyToChannel(channelData, i);
        }

        const wavBlob = audioBufferToWavBlob(chunkBuffer);
        chunks.push({
            blob: wavBlob,
            startTime: startSample / sampleRate,
        });

        currentSample += chunkSamples - overlapSamples;
    }

    return chunks;
};
