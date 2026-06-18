import numpy as np
import pywt
import torch
import torch.nn as nn

def wavelet_denoise(flux, wavelet='db4', level=2):
    """
    Applies Wavelet Transform denoising to a light curve flux.
    """
    if len(flux) == 0:
        return flux
        
    # Decompose the signal
    coeffs = pywt.wavedec(flux, wavelet, mode='per', level=level)
    
    # Thresholding (Universal threshold)
    sigma = np.median(np.abs(coeffs[-1])) / 0.6745
    uthresh = sigma * np.sqrt(2 * np.log(len(flux)))
    
    coeffs[1:] = (pywt.threshold(i, value=uthresh, mode='soft') for i in coeffs[1:])
    
    # Reconstruct the signal
    denoised_flux = pywt.waverec(coeffs, wavelet, mode='per')
    
    # Match length in case of odd lengths
    return denoised_flux[:len(flux)]

class DenoisingAutoencoder(nn.Module):
    """
    Advanced: 1D Autoencoder for denoising light curves.
    """
    def __init__(self, sequence_length):
        super(DenoisingAutoencoder, self).__init__()
        # Encoder
        self.encoder = nn.Sequential(
            nn.Conv1d(1, 16, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool1d(2, padding=0, ceil_mode=True),
            nn.Conv1d(16, 8, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool1d(2, padding=0, ceil_mode=True)
        )
        # Decoder
        self.decoder = nn.Sequential(
            nn.Upsample(scale_factor=2),
            nn.Conv1d(8, 16, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.Upsample(scale_factor=2),
            nn.Conv1d(16, 1, kernel_size=3, padding=1)
        )
        self.seq_len = sequence_length

    def forward(self, x):
        encoded = self.encoder(x)
        decoded = self.decoder(encoded)
        # Ensure output length matches input length exactly
        return decoded[:, :, :self.seq_len]

def autoencoder_denoise(flux, model_path=None):
    """
    Applies Autoencoder denoising. If model_path is provided, loads the pre-trained weights.
    """
    seq_len = len(flux)
    if seq_len == 0:
        return flux
        
    model = DenoisingAutoencoder(sequence_length=seq_len)
    if model_path:
        model.load_state_dict(torch.load(model_path))
    model.eval()
    
    # Reshape for Conv1D: [batch, channel, seq_len]
    x_tensor = torch.tensor(flux, dtype=torch.float32).view(1, 1, -1)
    
    with torch.no_grad():
        denoised = model(x_tensor)
        
    return denoised.view(-1).numpy()
