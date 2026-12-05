package testes;

import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;

import java.nio.file.Files;
import java.nio.file.Path;

public class BaixadorS3 {

    public static Path baixar(String bucket, String chave, String destino) throws Exception {
        Path caminho = Path.of(destino);
        Files.deleteIfExists(caminho);

        try (S3Client s3 = S3Client.builder().region(Region.US_EAST_1).build()) {
            s3.getObject(
                    GetObjectRequest.builder().bucket(bucket).key(chave).build(),
                    caminho
            );
        }

        System.out.println("Arquivo baixado do S3: " + caminho.toAbsolutePath());
        return caminho;
    }
}